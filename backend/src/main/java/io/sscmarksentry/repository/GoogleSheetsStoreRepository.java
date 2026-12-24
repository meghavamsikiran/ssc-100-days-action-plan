package io.sscmarksentry.repository;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Repository;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Repository
public class GoogleSheetsStoreRepository implements StoreRepository {

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public GoogleSheetsStoreRepository(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NORMAL)
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    @Override
    public JsonNode fetch(String targetUrl) throws Exception {
        String sep = targetUrl.contains("?") ? "&" : "?";
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(targetUrl + sep + "t=" + System.currentTimeMillis()))
                .timeout(Duration.ofSeconds(25))
                .GET()
                .build();
        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("Google Sheets GET failed with HTTP " + res.statusCode());
        }
        return objectMapper.readTree(res.body());
    }

    @Override
    public JsonNode save(String rawJsonPayload, String targetUrl) throws Exception {
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(targetUrl))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "text/plain;charset=utf-8")
                .POST(HttpRequest.BodyPublishers.ofString(rawJsonPayload))
                .build();
        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("Google Sheets POST failed with HTTP " + res.statusCode());
        }
        return objectMapper.readTree(res.body());
    }
}
