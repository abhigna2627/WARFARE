package com.game.model;

/**
 * Represents the Faction that characters align with.
 */
public enum Faction {
    EARTH_COALITION("Earth Coalition"),
    DEMONIC_REALM("Demonic Realm");

    private final String displayName;

    Faction(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
