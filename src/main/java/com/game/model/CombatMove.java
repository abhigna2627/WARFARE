package com.game.model;

import java.util.concurrent.ThreadLocalRandom;

/**
 * Represents an individual action or attack that characters can perform during combat.
 */
public class CombatMove {
    private final String name;
    private final MoveType type;
    private final int minDamage;
    private final int maxDamage;
    private final int energyCost;
    private final String description;

    public CombatMove(String name, MoveType type, int minDamage, int maxDamage, int energyCost, String description) {
        this.name = name;
        this.type = type;
        this.minDamage = minDamage;
        this.maxDamage = maxDamage;
        this.energyCost = energyCost;
        this.description = description;
    }

    public String getName() {
        return name;
    }

    public MoveType getType() {
        return type;
    }

    public int getMinDamage() {
        return minDamage;
    }

    public int getMaxDamage() {
        return maxDamage;
    }

    public int getEnergyCost() {
        return energyCost;
    }

    public String getDescription() {
        return description;
    }

    /**
     * Calculates a random base damage within the move's damage bounds.
     * Use of standard ThreadLocalRandom for range-based calculations.
     */
    public int generateBaseDamage() {
        if (minDamage >= maxDamage) {
            return minDamage;
        }
        return ThreadLocalRandom.current().nextInt(minDamage, maxDamage + 1);
    }
}
