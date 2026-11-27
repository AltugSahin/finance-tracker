package com.altug.finance.demo;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Profiles;
import org.springframework.mock.env.MockEnvironment;

/** The seeder's profile expression decides whether it exists at all. */
class DemoProfileGuardTests {

    private static boolean activeWith(String... profiles) {
        String[] expression = DemoDataSeeder.class.getAnnotation(Profile.class).value();
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles(profiles);
        return environment.acceptsProfiles(Profiles.of(expression));
    }

    @Test
    void runsOnlyWithTheDemoProfileAndNeverInProduction() {
        assertThat(activeWith("demo")).isTrue();
        assertThat(activeWith()).isFalse();
        assertThat(activeWith("dev")).isFalse();
        assertThat(activeWith("prod")).isFalse();
        assertThat(activeWith("demo", "prod")).isFalse();
        assertThat(activeWith("demo", "production")).isFalse();
    }
}
