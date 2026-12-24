package io.sscmarksentry.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Iterator;
import java.util.Map;

@Service
public class GoogleSheetsSyncService {

    private static final int MAX_PAYLOAD_CHARS = 5_000_000;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String defaultCloudUrl;

    public GoogleSheetsSyncService(
            ObjectMapper objectMapper,
            @Value("${app.google-sheets-url}") String defaultCloudUrl) {
        this.objectMapper = objectMapper;
        this.defaultCloudUrl = defaultCloudUrl;
        this.httpClient = HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NORMAL)
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public JsonNode fetchStore(String overrideUrl) throws Exception {
        String target = resolveUrl(overrideUrl);
        String sep = target.contains("?") ? "&" : "?";
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(target + sep + "t=" + System.currentTimeMillis()))
                .timeout(Duration.ofSeconds(25))
                .GET()
                .build();
        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("Google Sheets GET failed with HTTP " + res.statusCode());
        }
        return objectMapper.readTree(res.body());
    }

    public JsonNode pushStore(JsonNode storeNode, String overrideUrl) throws Exception {
        validateStorePayload(storeNode);
        String raw = objectMapper.writeValueAsString(storeNode);
        if (raw.length() > MAX_PAYLOAD_CHARS) {
            throw new IllegalArgumentException("Payload exceeds maximum allowed size");
        }
        String target = resolveUrl(overrideUrl);
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(target))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "text/plain;charset=utf-8")
                .POST(HttpRequest.BodyPublishers.ofString(raw))
                .build();
        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("Google Sheets POST failed with HTTP " + res.statusCode());
        }
        return objectMapper.readTree(res.body());
    }

    private String resolveUrl(String overrideUrl) {
        String url = (overrideUrl == null || overrideUrl.isBlank()) ? defaultCloudUrl : overrideUrl.trim();
        if (!url.matches("^https://script\\.google\\.com/macros/s/[^/]+/exec(\\?.*)?$")) {
            throw new IllegalArgumentException("Invalid Google Apps Script Web App /exec URL");
        }
        return url;
    }

    private void validateStorePayload(JsonNode node) {
        if (node == null || !node.isObject()) {
            throw new IllegalArgumentException("Invalid payload: expected a JSON object");
        }
        JsonNode years = node.get("years");
        if (years == null || !years.isObject() || years.isEmpty()) {
            throw new IllegalArgumentException("Invalid payload: 'years' must contain at least one academic year");
        }
        Iterator<Map.Entry<String, JsonNode>> it = years.fields();
        while (it.hasNext()) {
            Map.Entry<String, JsonNode> entry = it.next();
            if (entry.getValue() == null || !entry.getValue().isObject()) {
                throw new IllegalArgumentException("Invalid payload: year entry '" + entry.getKey() + "' must be an object");
            }
        }
    }
}

