<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Select your faction and warrior in WARZONE: The Final Clash, a turn-based dark-fantasy web combat game.">
    <title>WARZONE: The Final Clash - Select Character</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/styles.css">
</head>
<body>

    <header>
        <h1 id="main-title">WARZONE</h1>
        <p class="subtitle">The Final Clash</p>
    </header>

    <div class="container">
        <div class="glass-panel">
            <h2 class="select-title">CHOOSE YOUR WARRIOR</h2>
            
            <div class="character-grid">
                <!-- Shadow Ninja Card -->
                <div class="char-card earth-card" onclick="selectCharacter('Shadow Ninja')" id="card-shadow-ninja">
                    <div>
                        <span class="faction-badge">Earth Coalition</span>
                        <h3 class="char-name">Shadow Ninja</h3>
                        <p class="char-desc">
                            A swift assassin of the night. Employs precision strikes and gains special combat damage multipliers when fighting with full Energy. Wields the cosmic void.
                        </p>
                    </div>
                    <div>
                        <div class="stat-preview">
                            <div class="stat-item">
                                <p class="stat-label">Health</p>
                                <p class="stat-val hp-val">100 HP</p>
                            </div>
                            <div class="stat-item">
                                <p class="stat-label">Style</p>
                                <p class="stat-val" style="color: var(--earth-color)">Speed</p>
                            </div>
                        </div>
                        <button class="select-btn" id="btn-select-ninja">Select Ninja</button>
                    </div>
                </div>

                <!-- Cyber Assassin Card -->
                <div class="char-card earth-card" onclick="selectCharacter('Cyber Assassin')" id="card-cyber-assassin">
                    <div>
                        <span class="faction-badge">Earth Coalition</span>
                        <h3 class="char-name">Cyber Assassin</h3>
                        <p class="char-desc">
                            An executioner integrated with high-tech weaponry. Deals 40% execution damage bonus to targets below 40% health. Fast and deadly.
                        </p>
                    </div>
                    <div>
                        <div class="stat-preview">
                            <div class="stat-item">
                                <p class="stat-label">Health</p>
                                <p class="stat-val hp-val">90 HP</p>
                            </div>
                            <div class="stat-item">
                                <p class="stat-label">Style</p>
                                <p class="stat-val" style="color: var(--earth-color)">Burst</p>
                            </div>
                        </div>
                        <button class="select-btn" id="btn-select-cyber">Select Assassin</button>
                    </div>
                </div>

                <!-- Vampire Lord Card -->
                <div class="char-card demon-card" onclick="selectCharacter('Vampire Lord')" id="card-vampire-lord">
                    <div>
                        <span class="faction-badge">Demonic Realm</span>
                        <h3 class="char-name">Vampire Lord</h3>
                        <p class="char-desc">
                            An immortal master of dark alchemy. Heals himself by stealing life force from enemies. Gains desperation damage when below 35% health.
                        </p>
                    </div>
                    <div>
                        <div class="stat-preview">
                            <div class="stat-item">
                                <p class="stat-label">Health</p>
                                <p class="stat-val hp-val">110 HP</p>
                            </div>
                            <div class="stat-item">
                                <p class="stat-label">Style</p>
                                <p class="stat-val" style="color: var(--demon-color)">Lifesteal</p>
                            </div>
                        </div>
                        <button class="select-btn" id="btn-select-vampire">Select Lord</button>
                    </div>
                </div>

                <!-- Abyssal Behemoth Card -->
                <div class="char-card demon-card" onclick="selectCharacter('Abyssal Behemoth')" id="card-abyssal-behemoth">
                    <div>
                        <span class="faction-badge">Demonic Realm</span>
                        <h3 class="char-name">Abyssal Behemoth</h3>
                        <p class="char-desc">
                            A massive titan emerging from the deep nether. Possesses a giant health pool and has a passive ability that reduces all incoming damage by 15%.
                        </p>
                    </div>
                    <div>
                        <div class="stat-preview">
                            <div class="stat-item">
                                <p class="stat-label">Health</p>
                                <p class="stat-val hp-val">150 HP</p>
                            </div>
                            <div class="stat-item">
                                <p class="stat-label">Style</p>
                                <p class="stat-val" style="color: var(--demon-color)">Tank</p>
                            </div>
                        </div>
                        <button class="select-btn" id="btn-select-behemoth">Select Behemoth</button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Hidden selection form -->
    <form id="selectForm" action="${pageContext.request.contextPath}/game" method="post">
        <input type="hidden" name="action" value="start" />
        <input type="hidden" id="selectedClass" name="characterClass" value="" />
    </form>

    <script>
        function selectCharacter(className) {
            document.getElementById('selectedClass').value = className;
            document.getElementById('selectForm').submit();
        }
    </script>
</body>
</html>
