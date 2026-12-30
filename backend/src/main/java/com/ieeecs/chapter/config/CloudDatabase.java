package com.ieeecs.chapter.config;

import com.zaxxer.hikari.HikariDataSource;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/** Connects to Neon with the postgresql://user:password@host/name address it gives out. */
@Configuration
@Profile("cloud")
class CloudDatabase {

    @Bean
    DataSource dataSource(@Value("${DATABASE_URL}") String address) {
        URI uri = URI.create(address.strip());
        String[] login = uri.getRawUserInfo().split(":", 2);
        String port = uri.getPort() > 0 ? ":" + uri.getPort() : "";
        boolean plain = uri.getQuery() != null && uri.getQuery().contains("sslmode=disable");

        HikariDataSource pool = new HikariDataSource();
        // prepareThreshold=0 is needed by Neon's "-pooler" addresses.
        pool.setJdbcUrl("jdbc:postgresql://" + uri.getHost() + port + uri.getPath()
            + "?prepareThreshold=0&sslmode=" + (plain ? "disable" : "require"));
        pool.setUsername(decode(login[0]));
        pool.setPassword(decode(login[1]));
        pool.setMaximumPoolSize(5);
        // Close idle connections, so the free database can sleep and save its monthly hours.
        pool.setMinimumIdle(0);
        pool.setIdleTimeout(60_000);
        return pool;
    }

    private static String decode(String s) {
        return URLDecoder.decode(s.replace("+", "%2B"), StandardCharsets.UTF_8);
    }
}
