package com.altug.finance.importer;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.ConfigurationPropertySources;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.io.ClassPathResource;

/** The sample files offered by the front end must stay readable with the shipped profiles. */
class SampleFilesTests {

    private static final Path SAMPLES = Path.of("..", "frontend", "public", "samples");

    @Test
    void eachSampleHasFourGoodRowsAndOneBadDate() throws IOException {
        var sources = new YamlPropertySourceLoader()
                .load("profiles", new ClassPathResource("import-profiles.yml"));
        var profiles = new Binder(ConfigurationPropertySources.from(sources))
                .bind("app.import", ImportProperties.class)
                .get()
                .profiles();

        for (String[] sample : new String[][] {
                {"ornek-generic-tr.csv", "generic-tr"}, {"sample-generic-en.csv", "generic-en"}}) {
            ParsedStatement result = new StatementParser()
                    .parse(Files.readAllBytes(SAMPLES.resolve(sample[0])), profiles.get(sample[1]));

            assertThat(result.rows()).as(sample[0]).hasSize(4);
            assertThat(result.errors()).as(sample[0]).extracting("code")
                    .containsExactly(RowProblem.INVALID_DATE);
        }
    }
}
