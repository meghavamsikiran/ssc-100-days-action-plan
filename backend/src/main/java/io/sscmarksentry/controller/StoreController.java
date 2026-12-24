package io.sscmarksentry.controller;

import com.fasterxml.jackson.databind.JsonNode;
import io.sscmarksentry.service.GoogleSheetsSyncService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class StoreController {

    private final GoogleSheetsSyncService syncService;

    public StoreController(GoogleSheetsSyncService syncService) {
        this.syncService = syncService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("ok", true, "service", "ssc-marks-backend", "storage", "google-sheets");
    }

    @GetMapping("/store")
    public ResponseEntity<?> getStore(@RequestHeader(value = "X-Cloud-Url", required = false) String cloudUrl) {
        try {
            JsonNode result = syncService.fetchStore(cloudUrl);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("ok", false, "error", String.valueOf(e.getMessage())));
        }
    }

    @PostMapping("/store")
    public ResponseEntity<?> saveStore(
            @RequestBody JsonNode body,
            @RequestHeader(value = "X-Cloud-Url", required = false) String cloudUrl) {
        try {
            JsonNode result = syncService.pushStore(body, cloudUrl);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("ok", false, "error", String.valueOf(e.getMessage())));
        }
    }
}

