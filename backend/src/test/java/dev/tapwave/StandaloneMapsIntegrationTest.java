package dev.tapwave;

import static org.assertj.core.api.Assertions.assertThat;

import dev.tapwave.beatmap.BeatmapService;
import dev.tapwave.beatmap.BeatmapSummary;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import tools.jackson.databind.json.JsonMapper;

/** The live game plays the maps in frontend/static-api, so they must be the ones this app generates. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
class StandaloneMapsIntegrationTest {

    private static final Path FILES = Path.of("../frontend/static-api");
    private static final String HINT = "%s is out of date: run tools/export-maps.sh";

    @Autowired
    BeatmapService maps;
    @Autowired
    JsonMapper json;

    @Test
    void exportedMapsMatchTheGeneratedOnes() throws IOException {
        assertSame("beatmaps.json", maps.list());
        for (BeatmapSummary map : maps.list()) {
            assertSame("beatmaps/" + map.id() + ".json", maps.detail(map.id()));
        }
    }

    private void assertSame(String file, Object generated) throws IOException {
        assertThat(json.readTree(Files.readString(FILES.resolve(file))))
                .as(HINT, file)
                .isEqualTo(json.readTree(json.writeValueAsString(generated)));
    }
}
