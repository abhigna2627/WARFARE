package com.game.controller;

import com.game.model.Character;
import com.game.model.CombatMove;
import com.game.model.Faction;
import com.game.model.MoveType;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Controller in our MVC architecture.
 * Manages game state, processes player and enemy action cycles,
 * and maintains the session data for JSPs to display.
 */
@WebServlet("/game")
public class GameControllerServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private final Random random = new Random();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        HttpSession session = request.getSession();
        Character player = (Character) session.getAttribute("player");
        
        if (player == null) {
            // No active game, send to character selection
            request.getRequestDispatcher("/index.jsp").forward(request, response);
        } else {
            // Active game, display battleground
            request.getRequestDispatcher("/warzone.jsp").forward(request, response);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        String action = request.getParameter("action");
        HttpSession session = request.getSession();

        if ("start".equalsIgnoreCase(action)) {
            handleStartGame(request, session);
        } else if ("move".equalsIgnoreCase(action)) {
            handleCombatTurn(request, session);
        } else if ("restart".equalsIgnoreCase(action)) {
            handleRestartGame(session);
        }

        // Post-Redirect-Get Pattern to avoid form resubmission
        response.sendRedirect(request.getContextPath() + "/game");
    }

    private void handleStartGame(HttpServletRequest request, HttpSession session) {
        String playerClass = request.getParameter("characterClass");
        if (playerClass == null || playerClass.isEmpty()) {
            playerClass = "Shadow Ninja";
        }

        // Instantiate Player Character
        Character player = new Character(playerClass);

        // Matchmaking AI Opponent (Opposite Faction)
        Character opponent;
        if (player.getFaction() == Faction.EARTH_COALITION) {
            // Player is Earth, choose from Demonic Realm
            String[] demonicClasses = {"Vampire Lord", "Abyssal Behemoth"};
            String randomDemon = demonicClasses[random.nextInt(demonicClasses.length)];
            opponent = new Character(randomDemon);
        } else {
            // Player is Demon, choose from Earth Coalition
            String[] earthClasses = {"Shadow Ninja", "Cyber Assassin"};
            String randomEarth = earthClasses[random.nextInt(earthClasses.length)];
            opponent = new Character(randomEarth);
        }

        List<String> battleLog = new ArrayList<>();
        battleLog.add("⚡ BATTLE INITIATED! ⚡");
        battleLog.add(player.getName() + " (" + player.getFaction().getDisplayName() + ") vs " + 
                      opponent.getName() + " (" + opponent.getFaction().getDisplayName() + ")");
        battleLog.add("The battlefield shakes as the warriors clash...");

        // Store states in session
        session.setAttribute("player", player);
        session.setAttribute("opponent", opponent);
        session.setAttribute("battleLog", battleLog);
        session.setAttribute("status", "PLAYING");
        session.setAttribute("turn", "PLAYER");
    }

    @SuppressWarnings("unchecked")
    private void handleCombatTurn(HttpServletRequest request, HttpSession session) {
        Character player = (Character) session.getAttribute("player");
        Character opponent = (Character) session.getAttribute("opponent");
        List<String> battleLog = (List<String>) session.getAttribute("battleLog");
        String status = (String) session.getAttribute("status");
        String turn = (String) session.getAttribute("turn");

        if (player == null || opponent == null || !"PLAYING".equals(status) || !"PLAYER".equals(turn)) {
            return;
        }

        int moveIndex;
        try {
            moveIndex = Integer.parseInt(request.getParameter("moveIndex"));
        } catch (NumberFormatException e) {
            return;
        }

        // Get Player's selected CombatMove
        List<CombatMove> playerMoves = player.getMoves();
        if (moveIndex < 0 || moveIndex >= playerMoves.size()) {
            return;
        }
        CombatMove playerMove = playerMoves.get(moveIndex);

        // Verify Energy Requirements
        if (player.getEnergy() < playerMove.getEnergyCost()) {
            battleLog.add("❌ Not enough energy to perform " + playerMove.getName() + "!");
            session.setAttribute("battleLog", battleLog);
            return;
        }

        // --- PLAYER TURN ---
        // 1. Calculate dynamic damage using custom lambda bi-function in Character.java
        int playerDamage = player.calculateDynamicDamage(playerMove, opponent);
        
        // 2. Apply move, update logs, adjust HP/Energy
        String playerResult = player.executeMove(playerMove, opponent, playerDamage);
        battleLog.add(playerResult);

        // Check if Opponent has fallen
        if (opponent.getHp() <= 0) {
            battleLog.add("💀 " + opponent.getName() + " has been defeated!");
            // Set Win Condition based on Winning Character's Faction
            if (player.getFaction() == Faction.EARTH_COALITION) {
                session.setAttribute("status", "EARTH IS SAVED!");
            } else {
                session.setAttribute("status", "DEMONS ARE SAVED!");
            }
            session.setAttribute("battleLog", battleLog);
            return;
        }

        // --- ENEMY/AI COUNTER-ATTACK ---
        session.setAttribute("turn", "ENEMY");
        executeEnemyTurn(player, opponent, battleLog, session);
    }

    private void executeEnemyTurn(Character player, Character opponent, List<String> battleLog, HttpSession session) {
        // AI chooses move dynamically using Streams and Collections
        CombatMove chosenMove = null;

        // 1. Try to fetch the best Ultimate or World Blaster using stream search
        CombatMove bestUltimate = opponent.selectBestUltimate();

        if (bestUltimate != null && opponent.getEnergy() >= bestUltimate.getEnergyCost()) {
            // AI will prioritize Ultimates/World Blasters when energy is sufficient
            chosenMove = bestUltimate;
        } else {
            // 2. Filter standard Strike moves using streams
            List<CombatMove> standardStrikes = opponent.getMovesByType(MoveType.STRIKE);
            if (!standardStrikes.isEmpty()) {
                // Select standard attack
                chosenMove = standardStrikes.get(0);
            } else if (!opponent.getMoves().isEmpty()) {
                // Fallback: select first move
                chosenMove = opponent.getMoves().get(0);
            }
        }

        if (chosenMove != null) {
            // Calculate dynamic damage using the AI character's parameters
            int enemyDamage = opponent.calculateDynamicDamage(chosenMove, player);
            
            // Execute move on player
            String enemyResult = opponent.executeMove(chosenMove, player, enemyDamage);
            battleLog.add("⚡ AI COUNTER: " + enemyResult);

            // Check if Player has fallen
            if (player.getHp() <= 0) {
                battleLog.add("💀 " + player.getName() + " has fallen in battle!");
                // Set Win Condition based on Winning Character's Faction (in this case, Opponent wins)
                if (opponent.getFaction() == Faction.EARTH_COALITION) {
                    session.setAttribute("status", "EARTH IS SAVED!");
                } else {
                    session.setAttribute("status", "DEMONS ARE SAVED!");
                }
            }
        }

        // Hand turn back to player
        session.setAttribute("turn", "PLAYER");
        session.setAttribute("battleLog", battleLog);
    }

    private void handleRestartGame(HttpSession session) {
        // Clear session parameters to reset the game state
        session.removeAttribute("player");
        session.removeAttribute("opponent");
        session.removeAttribute("battleLog");
        session.removeAttribute("status");
        session.removeAttribute("turn");
    }
}
