package com.altug.finance.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class ClockConfig {

    /**
     * Single source of "now", so time-dependent logic can be tested with a fixed clock. The zone
     * decides which calendar day it is, for example when a recurring transaction becomes due.
     */
    @Bean
    public Clock clock(@Value("${app.time-zone:Europe/Istanbul}") ZoneId zone) {
        return Clock.system(zone);
    }
}
