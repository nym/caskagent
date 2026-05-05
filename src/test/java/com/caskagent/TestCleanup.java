package com.caskagent;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Wipes mutable rows between tests using a single TRUNCATE ... CASCADE.
 * Sidesteps Hibernate's @OneToOne cascade-load behaviour that JPA's deleteAll() triggers.
 * Preserves seed rows: app_user(id=1) and the built-in issue_types (LPA_drop, bulk_drop).
 */
@Component
public class TestCleanup {

    private final JdbcTemplate jdbc;

    public TestCleanup(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void wipe() {
        jdbc.execute("""
            TRUNCATE
                issue,
                provenance_event,
                operation,
                location,
                asset_tag,
                asset,
                tag,
                asset_type,
                warehouse,
                customer,
                organization,
                distillery,
                region
            RESTART IDENTITY CASCADE
        """);
        // Custom (non-built-in) issue types
        jdbc.update("DELETE FROM issue_type WHERE name NOT IN ('LPA_drop', 'bulk_drop')");
    }
}
