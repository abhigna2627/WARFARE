<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ page import="com.game.model.Character" %>
<%@ page import="com.game.model.CombatMove" %>
<%@ page import="com.game.model.Faction" %>
<%@ page import="com.game.model.MoveType" %>
<%@ page import="java.util.List" %>
<%
    // Fetch attributes from session
    Character player = (Character) session.getAttribute("player");
    Character opponent = (Character) session.getAttribute("opponent");
    List<String> battleLog = (List<String>) session.getAttribute("battleLog");
    String status = (String) session.getAttribute("status");
    String turn = (String) session.getAttribute("turn");

    // Redirect to selection screen if game is not initialized
    if (player == null || opponent == null) {
        response.sendRedirect(request.getContextPath() + "/game");
        return;
    }

    // Determine avatar symbols for HUD
    String playerAvatar = "🥷";
    if ("Cyber Assassin".equals(player.getCharacterClass())) playerAvatar = "🤖";
    else if ("Vampire Lord".equals(player.getCharacterClass())) playerAvatar = "🧛";
    else if ("Abyssal Behemoth".equals(player.getCharacterClass())) playerAvatar = "👹";

    String opponentAvatar = "🥷";
    if ("Cyber Assassin".equals(opponent.getCharacterClass())) opponentAvatar = "🤖";
    else if ("Vampire Lord".equals(opponent.getCharacterClass())) opponentAvatar = "🧛";
    else if ("Abyssal Behemoth".equals(opponent.getCharacterClass())) opponentAvatar = "👹";

    // Faction styling classes
    String playerFactionClass = player.getFaction() == Faction.EARTH_COALITION ? "earth-glow" : "demon-glow";
    String opponentFactionClass = opponent.getFaction() == Faction.EARTH_COALITION ? "earth-glow" : "demon-glow";
%>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Engage in combat in WARZONE: The Final Clash. Select your moves and save your faction.">
    <title>WARZONE: The Final Clash - Battle Arena</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/styles.css">
    <style>
        /* --- WEBGL VIEWPORT OVERRIDES --- */
        #webgl-viewport-panel {
            position: relative;
            border-radius: 20px;
            background: var(--glass-bg);
            border: 1px solid var(--glass-border);
            transition: border-color 0.3s ease, box-shadow 0.3s ease;
        }
        #webgl-viewport-panel:hover {
            border-color: rgba(162, 122, 255, 0.2);
            box-shadow: 0 0 35px rgba(162, 122, 255, 0.15), var(--glass-shadow);
        }

        /* --- HUD PROGRESS BARS --- */
        .hud-bar-container {
            height: 10px;
            background: rgba(0, 0, 0, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 5px;
            overflow: hidden;
            box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.5);
            position: relative;
        }
        .hud-bar-fill {
            height: 100%;
            border-radius: 4px;
            transition: width 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
        }
        .hud-bar-fill.hp {
            background: linear-gradient(90deg, #d30000, #ff4c00, var(--hp-green));
            box-shadow: 0 0 10px rgba(0, 255, 102, 0.4);
        }
        .hud-bar-fill.energy {
            background: linear-gradient(90deg, #0055ff, var(--energy-blue), #00f0ff);
            box-shadow: 0 0 10px rgba(0, 240, 255, 0.4);
        }

        /* --- SUB-HUD TEXT --- */
        .hud-stat-line {
            display: flex;
            justify-content: space-between;
            font-size: 0.65rem;
            font-weight: 700;
            color: var(--text-muted);
            margin-top: 3px;
            text-shadow: 0 1px 2px rgba(0,0,0,0.8);
        }
    </style>
</head>
<body>

    <header style="padding: 15px 15px 5px;">
        <h1>WARZONE</h1>
        <p class="subtitle">The Final Clash</p>
    </header>

    <div class="container" style="max-height: calc(100vh - 100px); justify-content: flex-start;">
        
        <!-- Top Section: WebGL Battleground (Left) + Console Controls Panel (Right/Sidebar) -->
        <div class="webgl-battleground-row" style="display: flex; gap: 20px; margin-bottom: 10px; align-items: stretch; flex-wrap: wrap;">
            
            <!-- WebGL Render Arena Port (72% width) -->
            <div class="glass-panel" id="webgl-viewport-panel" style="flex: 7.2; padding: 10px; height: 380px; overflow: hidden; position: relative; min-width: 320px;">
                
                <!-- Floating Fighter HUD Overlay (Street Fighter style) -->
                <div id="webgl-hud-overlay" style="position: absolute; top: 15px; left: 15px; right: 15px; z-index: 10; display: flex; justify-content: space-between; pointer-events: none; font-family: 'Outfit', sans-serif;">
                    
                    <!-- Left HUD: Player -->
                    <div style="width: 41%; background: rgba(10, 5, 22, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(0, 240, 255, 0.25); border-radius: 12px; padding: 8px 14px; box-shadow: 0 4px 20px rgba(0, 240, 255, 0.15);">
                        <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px;">
                            <span style="font-weight: 700; color: #fff; font-size: 0.95rem; text-shadow: 0 0 5px var(--earth-color);"><%= playerAvatar %> <%= player.getName() %></span>
                            <span style="font-size: 0.65rem; color: var(--earth-color); font-weight: 700; letter-spacing: 1px; text-transform: uppercase;"><%= player.getCharacterClass() %></span>
                        </div>
                        
                        <!-- Health Meter -->
                        <div class="hud-bar-container" style="margin-bottom: 4px;">
                            <div class="hud-bar-fill hp" style="width: <%= (player.getHp() * 100) / player.getMaxHp() %>%;"></div>
                        </div>
                        
                        <!-- Energy Meter -->
                        <div class="hud-bar-container" style="height: 6px;">
                            <div class="hud-bar-fill energy" style="width: <%= player.getEnergy() %>%;"></div>
                        </div>

                        <div class="hud-stat-line">
                            <span style="color: var(--hp-green);">HP: <%= player.getHp() %> / <%= player.getMaxHp() %></span>
                            <span style="color: var(--energy-blue);">AP: <%= player.getEnergy() %> / 100</span>
                        </div>
                    </div>

                    <!-- Center HUD: Current Active Turn Banner -->
                    <div style="width: 16%; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                        <% if ("PLAYING".equals(status)) { %>
                            <span style="background: <%= "PLAYER".equals(turn) ? "var(--earth-color)" : "var(--demon-color)" %>; color: #000; font-size: 0.65rem; font-weight: 800; padding: 4px 12px; border-radius: 20px; text-transform: uppercase; letter-spacing: 1.5px; box-shadow: 0 0 12px <%= "PLAYER".equals(turn) ? "rgba(0, 240, 255, 0.8)" : "rgba(255, 0, 60, 0.8)" %>; pointer-events: auto;">
                                <%= "PLAYER".equals(turn) ? "YOUR TURN" : "AI TURN" %>
                            </span>
                        <% } %>
                    </div>

                    <!-- Right HUD: Opponent -->
                    <div style="width: 41%; background: rgba(10, 5, 22, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 0, 60, 0.25); border-radius: 12px; padding: 8px 14px; box-shadow: 0 4px 20px rgba(255, 0, 60, 0.15); text-align: right;">
                        <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; flex-direction: row-reverse;">
                            <span style="font-weight: 700; color: #fff; font-size: 0.95rem; text-shadow: 0 0 5px var(--demon-color);"><%= opponent.getName() %> <%= opponentAvatar %></span>
                            <span style="font-size: 0.65rem; color: var(--demon-color); font-weight: 700; letter-spacing: 1px; text-transform: uppercase;"><%= opponent.getCharacterClass() %></span>
                        </div>
                        
                        <!-- Health Meter -->
                        <div class="hud-bar-container" style="margin-bottom: 4px;">
                            <div class="hud-bar-fill hp" style="width: <%= (opponent.getHp() * 100) / opponent.getMaxHp() %>%; float: right;"></div>
                        </div>
                        
                        <!-- Energy Meter -->
                        <div class="hud-bar-container" style="height: 6px;">
                            <div class="hud-bar-fill energy" style="width: <%= opponent.getEnergy() %>%; float: right;"></div>
                        </div>

                        <div class="hud-stat-line" style="flex-direction: row-reverse;">
                            <span style="color: var(--hp-green);">HP: <%= opponent.getHp() %> / <%= opponent.getMaxHp() %></span>
                            <span style="color: var(--energy-blue);">AP: <%= opponent.getEnergy() %> / 100</span>
                        </div>
                    </div>

                </div>

                <!-- WebGL Canvas Mount -->
                <div id="webgl-container" style="width: 100%; height: 100%; border-radius: 12px; overflow: hidden; background: radial-gradient(circle, #0e051a, #030107);"></div>
            </div>

            <!-- Sidebar Console panel (28% width) -->
            <div style="flex: 2.8; display: flex; flex-direction: column; gap: 15px; min-width: 240px; height: 380px;">
                
                <!-- Action Buttons list (Top half) -->
                <div class="glass-panel action-panel" style="flex: 1.6; padding: 15px 20px; display: flex; flex-direction: column; justify-content: center; box-shadow: 0 0 15px rgba(162,122,255,0.05), var(--glass-shadow);">
                    <h3 class="action-title" style="font-size: 0.85rem; margin-bottom: 10px; letter-spacing: 2px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 6px; text-transform: uppercase;">ACTIONS</h3>
                    <div class="moves-container" style="display: flex; flex-direction: column; gap: 8px; overflow-y: auto; max-height: 180px; padding-right: 5px;">
                        <% 
                            List<CombatMove> moves = player.getMoves();
                            for (int i = 0; i < moves.size(); i++) {
                                CombatMove move = moves.get(i);
                                boolean isPlaying = "PLAYING".equals(status);
                                boolean isPlayerTurn = "PLAYER".equals(turn);
                                boolean hasEnergy = player.getEnergy() >= move.getEnergyCost();
                                boolean isDisabled = !isPlaying || !isPlayerTurn || !hasEnergy;

                                String moveTypeClass = move.getType().name().toLowerCase();
                        %>
                                <button class="move-btn <%= moveTypeClass %>-btn" 
                                        onclick="useMove(<%= i %>)" 
                                        <%= isDisabled ? "disabled" : "" %>
                                        style="padding: 8px 10px; min-height: unset; border-radius: 8px; margin: 0; width: 100%;"
                                        id="btn-move-<%= i %>">
                                    <span class="move-btn-name" style="font-size: 0.78rem; width: 100%; display: flex; justify-content: space-between;">
                                        <span><%= move.getName() %></span>
                                        <% if (move.getEnergyCost() > 0) { %>
                                            <span class="move-btn-cost" style="font-size: 0.58rem; padding: 1px 4px;">-<%= move.getEnergyCost() %> AP</span>
                                        <% } %>
                                    </span>
                                    <span class="move-btn-desc" style="font-size: 0.62rem; white-space: normal; line-height: 1.2; text-align: left; margin-top: 2px; color: var(--text-muted);"><%= move.getDescription() %></span>
                                </button>
                        <% 
                            } 
                        %>
                    </div>
                </div>

                <!-- Combat Feed Logs list (Bottom half) -->
                <div class="glass-panel log-panel" style="flex: 1.4; padding: 12px 20px; display: flex; flex-direction: column; box-shadow: var(--glass-shadow);">
                    <h3 class="log-title" style="font-size: 0.85rem; margin-bottom: 8px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 6px; letter-spacing: 2px; text-transform: uppercase;">COMBAT FEED</h3>
                    <div class="battle-log-viewport" id="battleLogViewport" style="flex: 1; overflow-y: auto; font-size: 0.72rem; line-height: 1.4; height: 110px; padding-right: 5px;">
                        <% 
                            if (battleLog != null) {
                                for (String entry : battleLog) {
                                    String formattedEntry = entry.replaceAll("\\*\\*(.*?)\\*\\*", "<strong>$1</strong>");
                        %>
                                    <div class="log-entry" style="padding: 4px 8px; font-size: 0.7rem; margin-bottom: 5px; border-radius: 4px;"><%= formattedEntry %></div>
                        <% 
                                }
                            } 
                        %>
                    </div>
                </div>

            </div>

        </div>

        <!-- Flee/Restart Bar -->
        <div style="width: 100%; display: flex; justify-content: flex-end; padding-right: 28%; margin-top: 5px;">
            <form action="${pageContext.request.contextPath}/game" method="post">
                <input type="hidden" name="action" value="restart">
                <button type="submit" class="danger-btn" style="padding: 8px 20px; font-size: 0.68rem; border-radius: 20px;" id="btn-surrender">Surrender & Restart Match</button>
            </form>
        </div>

    </div>

    <!-- Hidden move submission form -->
    <form id="moveForm" action="${pageContext.request.contextPath}/game" method="post" style="display:none;">
        <input type="hidden" name="action" value="move">
        <input type="hidden" id="moveIndexInput" name="moveIndex" value="">
    </form>

    <!-- Victory Overlay (Triggered on HP = 0) -->
    <% if ("EARTH IS SAVED!".equals(status) || "DEMONS ARE SAVED!".equals(status)) { %>
        <div class="victory-overlay" id="victory-overlay-container">
            <div class="victory-banner <%= "EARTH IS SAVED!".equals(status) ? "earth-won" : "demons-won" %>">
                <h2 class="victory-title" style="font-size: 2.5rem;"><%= status %></h2>
                <p class="victory-desc" style="font-size: 0.95rem; margin-bottom: 25px;">
                    <% if ("EARTH IS SAVED!".equals(status)) { %>
                        The shadows recede as the Earth Coalition triumphs over the demonic invaders! Justice and technology have restored peace to the realm.
                    <% } else { %>
                        All hope is extinguished. The Demonic Realm has devoured the mortal plane, claiming absolute victory in the final clash!
                    <% } %>
                </p>
                <form action="${pageContext.request.contextPath}/game" method="post">
                    <input type="hidden" name="action" value="restart">
                    <button type="submit" class="play-again-btn" id="btn-play-again">Play Again</button>
                </form>
            </div>
        </div>
    <% } %>

    <!-- Pass dynamic Context Path to JavaScript for texture loading -->
    <script>
        window.contextPath = '${pageContext.request.contextPath}';
    </script>

    <!-- WebGL Scripts & Custom Renderer -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/tween.js/18.6.4/tween.umd.js"></script>
    <script src="${pageContext.request.contextPath}/js/hybrid-renderer_v3.js"></script>
    <script>
        // Auto scroll combat logs to bottom
        window.addEventListener('DOMContentLoaded', () => {
            const viewport = document.getElementById('battleLogViewport');
            if (viewport) {
                viewport.scrollTop = viewport.scrollHeight;
            }

            // Read the last logged combat move and trigger matching WebGL animations
            <% if (battleLog != null && !battleLog.isEmpty()) { 
                String lastEntry = battleLog.get(battleLog.size() - 1);
                if (lastEntry.contains("AI COUNTER")) { %>
                    setTimeout(() => {
                        if (window.battleScene) window.battleScene.triggerAttack('DEMONIC_REALM');
                    }, 500);
                <% } else if (lastEntry.contains("used")) { %>
                    setTimeout(() => {
                        if (window.battleScene) window.battleScene.triggerAttack('EARTH_COALITION');
                    }, 500);
                <% }
            } %>
        });

        // Submit selected move
        function useMove(index) {
            document.getElementById('moveIndexInput').value = index;
            document.getElementById('moveForm').submit();
        }
    </script>
</body>
</html>
