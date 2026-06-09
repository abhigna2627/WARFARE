package com.game.model;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.function.BiFunction;
import java.util.stream.Collectors;

/**
 * Represents a combatant character in "WARZONE: The Final Clash".
 * This class demonstrates Advanced Java features like Collections (List),
 * Java Streams (filtering, finding max, mapping), and Lambda expressions (BiFunction).
 */
public class Character implements Serializable {
    private static final long serialVersionUID = 1L;

    private final String name;
    private final Faction faction;
    private final String characterClass;
    private final int maxHp;
    private int hp;
    private int energy;
    
    // Collection to store character's unique move-set
    private final List<CombatMove> moves;

    public Character(String characterClass) {
        this.characterClass = characterClass;
        this.energy = 0; // Characters start with 0 Energy and build it up
        this.moves = new ArrayList<>();

        // Initialize characters based on class choice
        if (characterClass.equalsIgnoreCase("Shadow Ninja")) {
            this.name = "Shadow Ninja";
            this.faction = Faction.EARTH_COALITION;
            this.maxHp = 100;
            this.hp = 100;
            // 3 specific moves (Standard, Heavy/Ultimate, World Blaster)
            this.moves.add(new CombatMove("Katana Slash", MoveType.STRIKE, 15, 22, 0, "A swift, silent slice that generates 20 Energy."));
            this.moves.add(new CombatMove("Kunai Storm", MoveType.ULTIMATE, 25, 35, 30, "Throws a volley of precision kunais. Costs 30 Energy."));
            this.moves.add(new CombatMove("Void Eclipse", MoveType.WORLD_BLASTER, 60, 80, 80, "Summons cosmic shadows to obliterate the target. Costs 80 Energy."));
        } 
        else if (characterClass.equalsIgnoreCase("Cyber Assassin")) {
            this.name = "Cyber Assassin";
            this.faction = Faction.EARTH_COALITION;
            this.maxHp = 90; // Glass-cannon
            this.hp = 90;
            this.moves.add(new CombatMove("Katana Slash", MoveType.STRIKE, 12, 25, 0, "A cybernetically enhanced blade slash that generates 20 Energy."));
            this.moves.add(new CombatMove("Kunai Storm", MoveType.ULTIMATE, 28, 38, 35, "Fires a swarm of homing nano-daggers. Costs 35 Energy."));
            this.moves.add(new CombatMove("Void Eclipse", MoveType.WORLD_BLASTER, 65, 85, 90, "Releases an unstable dark-matter singularity. Costs 90 Energy."));
        } 
        else if (characterClass.equalsIgnoreCase("Vampire Lord")) {
            this.name = "Vampire Lord";
            this.faction = Faction.DEMONIC_REALM;
            this.maxHp = 110;
            this.hp = 110;
            this.moves.add(new CombatMove("Hellfire Blast", MoveType.STRIKE, 14, 21, 0, "Shoots a blast of demonic fire that generates 20 Energy."));
            this.moves.add(new CombatMove("Soul Feast", MoveType.ULTIMATE, 20, 30, 40, "Drains the enemy's life force, healing self for 50% of damage. Costs 40 Energy."));
            this.moves.add(new CombatMove("Omega Ragnarok", MoveType.WORLD_BLASTER, 55, 75, 85, "Unleashes blood-rain and crimson lightning. Costs 85 Energy."));
        } 
        else if (characterClass.equalsIgnoreCase("Abyssal Behemoth")) {
            this.name = "Abyssal Behemoth";
            this.faction = Faction.DEMONIC_REALM;
            this.maxHp = 150; // Massive tank HP
            this.hp = 150;
            this.moves.add(new CombatMove("Hellfire Blast", MoveType.STRIKE, 10, 18, 0, "A crushing strike with a volcanic fist. Generates 20 Energy."));
            this.moves.add(new CombatMove("Soul Feast", MoveType.ULTIMATE, 18, 28, 35, "Roars to tear the target's spirit, healing self for 50% of damage. Costs 35 Energy."));
            this.moves.add(new CombatMove("Omega Ragnarok", MoveType.WORLD_BLASTER, 50, 70, 75, "Triggers a subterranean cataclysm. Costs 75 Energy."));
        } 
        else {
            throw new IllegalArgumentException("Unknown character class: " + characterClass);
        }
    }

    // Getters and Setters
    public String getName() {
        return name;
    }

    public Faction getFaction() {
        return faction;
    }

    public String getCharacterClass() {
        return characterClass;
    }

    public int getMaxHp() {
        return maxHp;
    }

    public int getHp() {
        return hp;
    }

    public int getEnergy() {
        return energy;
    }

    public List<CombatMove> getMoves() {
        return moves;
    }

    // Combat mechanics methods

    public void takeDamage(int amount) {
        // Abyssal Behemoth has a passive that reduces all incoming damage by 15%
        if (this.characterClass.equals("Abyssal Behemoth")) {
            amount = (int) (amount * 0.85);
        }
        this.hp = Math.max(0, this.hp - amount);
    }

    public void heal(int amount) {
        this.hp = Math.min(this.maxHp, this.hp + amount);
    }

    public void gainEnergy(int amount) {
        this.energy = Math.min(100, this.energy + amount);
    }

    public void consumeEnergy(int amount) {
        this.energy = Math.max(0, this.energy - amount);
    }

    /**
     * ADVANCED JAVA REQUIREMENT: STREAMS
     * Filters the moves collection by a specific MoveType using Stream API and Lambdas.
     */
    public List<CombatMove> getMovesByType(MoveType type) {
        return this.moves.stream()
                .filter(move -> move.getType() == type)
                .collect(Collectors.toList());
    }

    /**
     * ADVANCED JAVA REQUIREMENT: STREAMS
     * Uses Stream API to search and select the character's highest potential damage ultimate ability.
     */
    public CombatMove selectBestUltimate() {
        return this.moves.stream()
                .filter(m -> m.getType() == MoveType.WORLD_BLASTER || m.getType() == MoveType.ULTIMATE)
                .max(Comparator.comparingInt(CombatMove::getMaxDamage))
                .orElse(null);
    }

    /**
     * ADVANCED JAVA REQUIREMENT: LAMBDAS & FUNCTIONAL INTERFACES
     * Calculates the final dynamic damage of a move on a target.
     * Uses a Lambda expression to calculate faction modifiers and character-specific multipliers.
     */
    public int calculateDynamicDamage(CombatMove move, Character target) {
        // BiFunction Lambda to compute damage multiplier based on attacker class and defender health
        BiFunction<CombatMove, Character, Double> multiplierCalculator = (selectedMove, enemy) -> {
            double multiplier = 1.0;
            
            // 1. Cyber Assassin: Executioner passive - deals 40% more damage if opponent is below 40% HP
            if (this.characterClass.equals("Cyber Assassin") && enemy.getHp() < enemy.getMaxHp() * 0.4) {
                multiplier += 0.4;
            }
            
            // 2. Shadow Ninja: Precision passive - deals 25% extra damage if energy is full (>= 100)
            if (this.characterClass.equals("Shadow Ninja") && this.energy >= 100) {
                multiplier += 0.25;
            }
            
            // 3. Vampire Lord: Desperation lifesteal passive - deals 20% more damage when his own HP is below 35%
            if (this.characterClass.equals("Vampire Lord") && this.hp < this.maxHp * 0.35) {
                multiplier += 0.2;
            }
            
            return multiplier;
        };

        // Generate base damage range randomly
        int baseDamage = move.generateBaseDamage();
        
        // Execute the Lambda expression to get the multiplier
        double multiplier = multiplierCalculator.apply(move, target);
        
        return (int) (baseDamage * multiplier);
    }

    /**
     * Executes the combat move, updating target health, energy costs, and passive self-heals.
     * Returns a string summarizing the action log for UI output.
     */
    public String executeMove(CombatMove move, Character target, int finalDamage) {
        // Deal damage
        target.takeDamage(finalDamage);
        
        // Deduct energy cost
        this.consumeEnergy(move.getEnergyCost());

        // Basic description log
        StringBuilder log = new StringBuilder();
        log.append(this.name).append(" used **").append(move.getName())
           .append("** and dealt **").append(finalDamage).append("** damage to ").append(target.getName()).append(". ");

        // Class-specific effects processing
        // Vampire Lord / Abyssal Behemoth: "Soul Feast" heals the attacker for 50% of the damage dealt
        if (move.getName().equalsIgnoreCase("Soul Feast")) {
            int healAmount = finalDamage / 2;
            this.heal(healAmount);
            log.append(this.name).append(" feeds on their soul, recovering **").append(healAmount).append(" HP**! ");
        }

        // Standard strikes generate 20 energy on successful hit
        if (move.getType() == MoveType.STRIKE) {
            this.gainEnergy(20);
            log.append(this.name).append(" charges **20 Energy**.");
        }

        return log.toString();
    }
}
