package com.nova5.unified.platform.health;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public check that the API and database respond. It reveals no versions or addresses. */
@RestController
class HealthController {

    private static final Logger log = LoggerFactory.getLogger(HealthController.class);

    record Health(String status, String database) {}

    private final JdbcClient database;

    HealthController(JdbcClient database) {
        this.database = database;
    }

    @GetMapping("/api/v1/health")
    ResponseEntity<Health> health() {
        boolean up = databaseResponds();
        return ResponseEntity.status(up ? 200 : 503)
                .cacheControl(CacheControl.noStore())
                .body(new Health(up ? "UP" : "DEGRADED", up ? "UP" : "DOWN"));
    }

    private boolean databaseResponds() {
        try {
            return database.sql("select 1").query(Integer.class).single() == 1;
        } catch (DataAccessException e) {
            log.warn("Database check failed: {}", e.getClass().getSimpleName());
            return false;
        }
    }
}
