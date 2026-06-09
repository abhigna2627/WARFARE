package com.game.model;

/**
 * Categorizes combat moves to manage gameplay loops and damage multipliers.
 */
public enum MoveType {
    STRIKE("Strike"),
    ULTIMATE("Ultimate"),
    WORLD_BLASTER("World Blaster");

    private final String displayName;

    MoveType(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
