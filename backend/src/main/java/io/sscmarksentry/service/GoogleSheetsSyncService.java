package io.sscmarksentry.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.sscmarksentry.repository.StoreRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Iterator;
import java.util.Map;

@Service
public class GoogleSheetsSyncService {

    private static final int MAX_PAYLOAD_CHARS = 5_000_000;

    private final ObjectMapper objectMapper;
    private final StoreRepository storeRepository;
    private final String defaultCloudUrl;

    public GoogleSheetsSyncService(
            ObjectMapper objectMapper,
            StoreRepository storeRepository,
            @Value("${app.google-sheets-url}") String defaultCloudUrl) {
        this.objectMapper = objectMapper;
        this.storeRepository = storeRepository;
        this.defaultCloudUrl = defaultCloudUrl;
    }

    public JsonNode fetchStore(String overrideUrl) throws Exception {
        return storeRepository.fetch(resolveUrl(overrideUrl));
    }

    public JsonNode pushStore(JsonNode storeNode, String overrideUrl) throws Exception {
        validateStorePayload(storeNode);
        String raw = objectMapper.writeValueAsString(storeNode);
        if (raw.length() > MAX_PAYLOAD_CHARS) {
            throw new IllegalArgumentException("Payload exceeds maximum allowed size");
        }
        return storeRepository.save(raw, resolveUrl(overrideUrl));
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
