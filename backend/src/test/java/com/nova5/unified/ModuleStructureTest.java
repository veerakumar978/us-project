package com.nova5.unified;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

class ModuleStructureTest {

    @Test
    void modulesUseOnlyEachOthersPublicParts() {
        ApplicationModules.of(UnifiedPlatformApplication.class).verify();
    }
}
