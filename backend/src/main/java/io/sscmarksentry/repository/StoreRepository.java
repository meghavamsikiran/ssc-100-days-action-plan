package io.sscmarksentry.repository;

import com.fasterxml.jackson.databind.JsonNode;

public interface StoreRepository {
    JsonNode fetch(String targetUrl) throws Exception;

    JsonNode save(String rawJsonPayload, String targetUrl) throws Exception;
}
