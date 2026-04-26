class FootballGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        this.gameState = 'menu';
        this.currentLevel = 1;
        this.goalsNeeded = 3;
        this.goalsScored = 0;
        this.coins = 100;
        this.earnedCoinsThisLevel = 0;
        
        this.playerSkins = [
            { id: 0, name: '默认球员', color: '#e94560', price: 0, owned: true },
            { id: 1, name: '蓝色闪电', color: '#3498db', price: 200, owned: false },
            { id: 2, name: '绿色传奇', color: '#2ecc71', price: 300, owned: false },
            { id: 3, name: '黄金射手', color: '#f1c40f', price: 500, owned: false },
            { id: 4, name: '紫色幻影', color: '#9b59b6', price: 800, owned: false },
            { id: 5, name: '橙色火焰', color: '#e67e22', price: 600, owned: false }
        ];
        
        this.ballSkins = [
            { id: 0, name: '经典足球', color: '#ffffff', pattern: 'classic', price: 0, owned: true },
            { id: 1, name: '火焰球', color: '#ff6b35', pattern: 'flame', price: 150, owned: false },
            { id: 2, name: '闪电球', color: '#4ecdc4', pattern: 'lightning', price: 250, owned: false },
            { id: 3, name: '彩虹球', color: 'rainbow', pattern: 'rainbow', price: 400, owned: false },
            { id: 4, name: '钻石球', color: '#a8edea', pattern: 'diamond', price: 600, owned: false },
            { id: 5, name: '黑洞球', color: '#2c3e50', pattern: 'blackhole', price: 1000, owned: false }
        ];
        
        this.selectedPlayerSkin = 0;
        this.selectedBallSkin = 0;
        
        this.skills = {
            speed: { level: 0, maxLevel: 5, baseCooldown: 10000, baseDuration: 3000, cooldown: 0, active: false, activeUntil: 0 },
            shield: { level: 0, maxLevel: 5, baseCooldown: 15000, baseDuration: 4000, cooldown: 0, active: false, activeUntil: 0 },
            teleport: { level: 0, maxLevel: 5, baseCooldown: 20000, baseDuration: 0, cooldown: 0, active: false, activeUntil: 0 },
            dribble: { level: 0, maxLevel: 5, baseCooldown: 0, baseDuration: 0, cooldown: 0, active: false, activeUntil: 0 },
            power: { level: 0, maxLevel: 5, baseCooldown: 0, baseDuration: 0, cooldown: 0, active: false, activeUntil: 0 },
            luck: { level: 0, maxLevel: 5, baseCooldown: 0, baseDuration: 0, cooldown: 0, active: false, activeUntil: 0 }
        };
        
        this.skillUpgradeCosts = {
            speed: [100, 200, 400, 800, 1600],
            shield: [150, 300, 600, 1200, 2400],
            teleport: [200, 400, 800, 1600, 3200],
            dribble: [120, 240, 480, 960, 1920],
            power: [100, 200, 400, 800, 1600],
            luck: [180, 360, 720, 1440, 2880]
        };
        
        this.player = {
            x: 100,
            y: 300,
            radius: 20,
            speed: 4,
            hasBall: true
        };
        
        this.ball = {
            x: 100,
            y: 300,
            radius: 12,
            vx: 0,
            vy: 0,
            speed: 0,
            isMoving: false
        };
        
        this.goal = {
            x: this.width - 30,
            y: this.height / 2 - 60,
            width: 30,
            height: 120
        };
        
        this.defenders = [];
        this.particles = [];
        
        this.mouse = { x: 0, y: 0, down: false, shootStart: 0 };
        this.shootPower = 0;
        this.isShooting = false;
        
        this.powerBar = {
            x: 50,
            y: this.height - 50,
            width: 150,
            height: 20,
            max: 100
        };
        
        this.lastTime = 0;
        this.animationId = null;
        
        this.loadGameData();
        this.initEventListeners();
        this.initUI();
    }
    
    loadGameData() {
        try {
            const saved = localStorage.getItem('footballGameData');
            if (saved) {
                const data = JSON.parse(saved);
                this.coins = data.coins || 100;
                this.currentLevel = data.currentLevel || 1;
                
                if (data.playerSkins) {
                    data.playerSkins.forEach((saved, i) => {
                        if (this.playerSkins[i]) {
                            this.playerSkins[i].owned = saved.owned;
                        }
                    });
                }
                
                if (data.ballSkins) {
                    data.ballSkins.forEach((saved, i) => {
                        if (this.ballSkins[i]) {
                            this.ballSkins[i].owned = saved.owned;
                        }
                    });
                }
                
                this.selectedPlayerSkin = data.selectedPlayerSkin || 0;
                this.selectedBallSkin = data.selectedBallSkin || 0;
                
                if (data.skills) {
                    Object.keys(data.skills).forEach(key => {
                        if (this.skills[key]) {
                            this.skills[key].level = data.skills[key].level || 0;
                        }
                    });
                }
            }
        } catch (e) {
            console.log('无法加载存档:', e);
        }
    }
    
    saveGameData() {
        try {
            const data = {
                coins: this.coins,
                currentLevel: this.currentLevel,
                playerSkins: this.playerSkins.map(p => ({ owned: p.owned })),
                ballSkins: this.ballSkins.map(b => ({ owned: b.owned })),
                selectedPlayerSkin: this.selectedPlayerSkin,
                selectedBallSkin: this.selectedBallSkin,
                skills: {}
            };
            
            Object.keys(this.skills).forEach(key => {
                data.skills[key] = { level: this.skills[key].level };
            });
            
            localStorage.setItem('footballGameData', JSON.stringify(data));
        } catch (e) {
            console.log('无法保存存档:', e);
        }
    }
    
    initEventListeners() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('mousedown', (e) => {
            if (this.gameState !== 'playing') return;
            
            if (e.button === 0 && this.player.hasBall) {
                this.mouse.down = true;
                this.mouse.shootStart = Date.now();
                this.isShooting = true;
            }
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            if (this.gameState !== 'playing') return;
            
            if (e.button === 0 && this.mouse.down && this.isShooting) {
                this.shoot();
            }
            
            this.mouse.down = false;
            this.isShooting = false;
            this.shootPower = 0;
        });
        
        document.addEventListener('keydown', (e) => {
            if (this.gameState !== 'playing') return;
            
            if (e.code === 'Space' && this.player.hasBall) {
                this.autoShoot();
            }
            
            if (e.code === 'KeyQ') this.useSkill('speed');
            if (e.code === 'KeyW') this.useSkill('shield');
            if (e.code === 'KeyE') this.useSkill('teleport');
        });
        
        document.getElementById('startBtn').onclick = () => this.startGame();
        document.getElementById('shopBtn').onclick = () => this.showShop();
        document.getElementById('skillsBtn').onclick = () => this.showSkills();
        
        document.getElementById('backFromShop').onclick = () => this.showMenu();
        document.getElementById('backFromSkills').onclick = () => this.showMenu();
        
        document.getElementById('pauseBtn').onclick = () => this.pauseGame();
        document.getElementById('resumeBtn').onclick = () => this.resumeGame();
        document.getElementById('quitBtn').onclick = () => this.quitToMenu();
        
        document.getElementById('nextLevelBtn').onclick = () => this.nextLevel();
        document.getElementById('menuBtn').onclick = () => this.quitToMenu();
        
        document.getElementById('retryBtn').onclick = () => this.retryLevel();
        document.getElementById('gameOverMenuBtn').onclick = () => this.quitToMenu();
        
        document.getElementById('speedSkill').onclick = () => this.useSkill('speed');
        document.getElementById('shieldSkill').onclick = () => this.useSkill('shield');
        document.getElementById('teleportSkill').onclick = () => this.useSkill('teleport');
    }
    
    initUI() {
        this.updateCoinsDisplay();
        this.renderShop();
        this.renderSkills();
    }
    
    updateCoinsDisplay() {
        document.getElementById('coinsDisplay').textContent = this.coins;
        document.getElementById('shopCoins').textContent = this.coins;
        document.getElementById('skillsCoins').textContent = this.coins;
    }
    
    renderShop() {
        const playerShop = document.getElementById('playerShop');
        const ballShop = document.getElementById('ballShop');
        
        playerShop.innerHTML = '';
        ballShop.innerHTML = '';
        
        this.playerSkins.forEach((skin, index) => {
            const div = document.createElement('div');
            div.className = `shop-item ${skin.owned ? 'owned' : ''} ${!skin.owned && this.coins < skin.price ? 'disabled' : ''}`;
            
            div.innerHTML = `
                <div style="width: 40px; height: 40px; background: ${skin.color}; border-radius: 50%; margin: 0 auto 10px;"></div>
                <div style="color: white; font-size: 12px;">${skin.name}</div>
                <div class="price">${skin.owned ? (this.selectedPlayerSkin === index ? '使用中' : '点击使用') : skin.price + ' 金币'}</div>
            `;
            
            div.onclick = () => {
                if (skin.owned) {
                    this.selectedPlayerSkin = index;
                    this.saveGameData();
                    this.renderShop();
                } else if (this.coins >= skin.price) {
                    this.buyPlayerSkin(index);
                }
            };
            
            playerShop.appendChild(div);
        });
        
        this.ballSkins.forEach((ball, index) => {
            const div = document.createElement('div');
            div.className = `shop-item ${ball.owned ? 'owned' : ''} ${!ball.owned && this.coins < ball.price ? 'disabled' : ''}`;
            
            const colorDisplay = ball.color === 'rainbow' ? 
                'linear-gradient(45deg, red, orange, yellow, green, blue, purple)' : 
                ball.color;
            
            div.innerHTML = `
                <div style="width: 35px; height: 35px; background: ${colorDisplay}; border-radius: 50%; margin: 0 auto 10px; border: 2px solid #333;"></div>
                <div style="color: white; font-size: 12px;">${ball.name}</div>
                <div class="price">${ball.owned ? (this.selectedBallSkin === index ? '使用中' : '点击使用') : ball.price + ' 金币'}</div>
            `;
            
            div.onclick = () => {
                if (ball.owned) {
                    this.selectedBallSkin = index;
                    this.saveGameData();
                    this.renderShop();
                } else if (this.coins >= ball.price) {
                    this.buyBallSkin(index);
                }
            };
            
            ballShop.appendChild(div);
        });
    }
    
    renderSkills() {
        const panel = document.getElementById('skillsPanel');
        panel.innerHTML = '';
        
        const skillNames = {
            speed: '加速冲刺',
            shield: '能量护盾',
            teleport: '瞬间移动',
            dribble: '灵活盘带',
            power: '射门力量',
            luck: '幸运加成'
        };
        
        const skillDescs = {
            speed: '短暂提升移动速度',
            shield: '短暂免疫防守抢断',
            teleport: '瞬间移动到安全位置',
            dribble: '降低被抢断几率',
            power: '增加射门力量',
            luck: '进球后获得额外金币'
        };
        
        Object.keys(this.skills).forEach(key => {
            const skill = this.skills[key];
            const cost = skill.level < skill.maxLevel ? this.skillUpgradeCosts[key][skill.level] : null;
            const canUpgrade = cost && this.coins >= cost;
            
            const div = document.createElement('div');
            div.className = 'skill-item';
            div.innerHTML = `
                <h3>${skillNames[key]}</h3>
                <p>${skillDescs[key]}</p>
                <div class="skill-level">等级: ${skill.level}/${skill.maxLevel}</div>
                ${skill.level < skill.maxLevel ? `
                    <button class="btn upgrade-btn ${!canUpgrade ? 'disabled' : ''}" 
                            ${!canUpgrade ? 'disabled' : ''} 
                            data-skill="${key}">
                        ${cost} 金币升级
                    </button>
                ` : '<div style="color: #4caf50;">已满级</div>'}
            `;
            
            panel.appendChild(div);
        });
        
        panel.querySelectorAll('.upgrade-btn:not(.disabled)').forEach(btn => {
            btn.onclick = () => {
                const skillKey = btn.dataset.skill;
                this.upgradeSkill(skillKey);
            };
        });
    }
    
    buyPlayerSkin(index) {
        const skin = this.playerSkins[index];
        if (this.coins >= skin.price && !skin.owned) {
            this.coins -= skin.price;
            skin.owned = true;
            this.selectedPlayerSkin = index;
            this.saveGameData();
            this.updateCoinsDisplay();
            this.renderShop();
        }
    }
    
    buyBallSkin(index) {
        const ball = this.ballSkins[index];
        if (this.coins >= ball.price && !ball.owned) {
            this.coins -= ball.price;
            ball.owned = true;
            this.selectedBallSkin = index;
            this.saveGameData();
            this.updateCoinsDisplay();
            this.renderShop();
        }
    }
    
    upgradeSkill(key) {
        const skill = this.skills[key];
        if (skill.level < skill.maxLevel) {
            const cost = this.skillUpgradeCosts[key][skill.level];
            if (this.coins >= cost) {
                this.coins -= cost;
                skill.level++;
                this.saveGameData();
                this.updateCoinsDisplay();
                this.renderSkills();
            }
        }
    }
    
    useSkill(key) {
        if (this.gameState !== 'playing') return;
        
        const skill = this.skills[key];
        if (skill.level === 0) return;
        if (skill.cooldown > 0) return;
        if (skill.active) return;
        
        const cooldownReduction = 1 - (skill.level * 0.1);
        const durationBonus = 1 + (skill.level * 0.2);
        
        switch(key) {
            case 'speed':
                skill.active = true;
                skill.activeUntil = Date.now() + skill.baseDuration * durationBonus;
                skill.cooldown = skill.baseCooldown * cooldownReduction;
                this.addParticles(this.player.x, this.player.y, '#ffff00', 10);
                break;
                
            case 'shield':
                skill.active = true;
                skill.activeUntil = Date.now() + skill.baseDuration * durationBonus;
                skill.cooldown = skill.baseCooldown * cooldownReduction;
                this.addParticles(this.player.x, this.player.y, '#00ffff', 15);
                break;
                
            case 'teleport':
                const safeSpots = [
                    { x: 150, y: 150 },
                    { x: 150, y: this.height - 150 },
                    { x: 250, y: this.height / 2 },
                    { x: 100, y: this.height / 2 }
                ];
                
                let bestSpot = safeSpots[0];
                let maxDist = 0;
                
                safeSpots.forEach(spot => {
                    let minDefenderDist = Infinity;
                    this.defenders.forEach(d => {
                        const dist = Math.hypot(spot.x - d.x, spot.y - d.y);
                        minDefenderDist = Math.min(minDefenderDist, dist);
                    });
                    
                    if (minDefenderDist > maxDist) {
                        maxDist = minDefenderDist;
                        bestSpot = spot;
                    }
                });
                
                this.addParticles(this.player.x, this.player.y, '#ff00ff', 20);
                this.player.x = bestSpot.x;
                this.player.y = bestSpot.y;
                if (this.player.hasBall) {
                    this.ball.x = bestSpot.x;
                    this.ball.y = bestSpot.y;
                }
                this.addParticles(this.player.x, this.player.y, '#ff00ff', 20);
                
                skill.cooldown = skill.baseCooldown * cooldownReduction;
                break;
        }
    }
    
    updateSkillCooldowns(deltaTime) {
        Object.keys(this.skills).forEach(key => {
            const skill = this.skills[key];
            
            if (skill.cooldown > 0) {
                skill.cooldown -= deltaTime;
                if (skill.cooldown < 0) skill.cooldown = 0;
            }
            
            if (skill.active && skill.activeUntil > 0) {
                if (Date.now() > skill.activeUntil) {
                    skill.active = false;
                    skill.activeUntil = 0;
                }
            }
        });
        
        this.updateSkillUI();
    }
    
    updateSkillUI() {
        const skillButtons = {
            speed: document.getElementById('speedSkill'),
            shield: document.getElementById('shieldSkill'),
            teleport: document.getElementById('teleportSkill')
        };
        
        const cooldownDisplays = {
            speed: document.getElementById('speedCooldown'),
            shield: document.getElementById('shieldCooldown'),
            teleport: document.getElementById('teleportCooldown')
        };
        
        Object.keys(skillButtons).forEach(key => {
            const skill = this.skills[key];
            const btn = skillButtons[key];
            const cdDisplay = cooldownDisplays[key];
            
            if (skill.level === 0) {
                btn.classList.add('disabled');
                cdDisplay.textContent = '未解锁';
            } else if (skill.cooldown > 0) {
                btn.classList.add('disabled');
                cdDisplay.textContent = Math.ceil(skill.cooldown / 1000) + 's';
            } else if (skill.active) {
                btn.classList.remove('disabled');
                cdDisplay.textContent = '激活中';
            } else {
                btn.classList.remove('disabled');
                cdDisplay.textContent = '';
            }
        });
    }
    
    showMenu() {
        this.gameState = 'menu';
        this.hideAllScreens();
        document.getElementById('startScreen').classList.remove('hidden');
        document.getElementById('hud').classList.add('hidden');
        document.getElementById('skillBar').classList.add('hidden');
        
        this.renderShop();
        this.renderSkills();
    }
    
    showShop() {
        this.hideAllScreens();
        document.getElementById('shopScreen').classList.remove('hidden');
    }
    
    showSkills() {
        this.hideAllScreens();
        document.getElementById('skillsScreen').classList.remove('hidden');
    }
    
    hideAllScreens() {
        document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    }
    
    startGame() {
        this.gameState = 'playing';
        this.goalsScored = 0;
        this.earnedCoinsThisLevel = 0;
        this.initLevel();
        
        this.hideAllScreens();
        document.getElementById('hud').classList.remove('hidden');
        document.getElementById('skillBar').classList.remove('hidden');
        
        this.updateHUD();
        
        if (!this.animationId) {
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }
    
    initLevel() {
        this.player.x = 100;
        this.player.y = this.height / 2;
        this.player.hasBall = true;
        this.player.speed = 4 + this.skills.speed.level * 0.3;
        
        this.ball.x = this.player.x;
        this.ball.y = this.player.y;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.isMoving = false;
        
        this.defenders = [];
        this.particles = [];
        
        const defenderCount = Math.min(1 + Math.floor(this.currentLevel / 2), 5);
        
        for (let i = 0; i < defenderCount; i++) {
            this.defenders.push({
                x: 300 + (i * 120),
                y: 100 + Math.random() * (this.height - 200),
                radius: 20,
                speed: 1.5 + this.currentLevel * 0.3,
                patrolY: 100 + Math.random() * (this.height - 200),
                patrolRange: 100 + Math.random() * 100,
                direction: 1,
                chasing: false
            });
        }
        
        this.goalsNeeded = 2 + Math.floor(this.currentLevel / 3);
        
        Object.keys(this.skills).forEach(key => {
            this.skills[key].cooldown = 0;
            this.skills[key].active = false;
            this.skills[key].activeUntil = 0;
        });
    }
    
    pauseGame() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            document.getElementById('pauseScreen').classList.remove('hidden');
        }
    }
    
    resumeGame() {
        if (this.gameState === 'paused') {
            this.gameState = 'playing';
            document.getElementById('pauseScreen').classList.add('hidden');
            this.lastTime = performance.now();
        }
    }
    
    quitToMenu() {
        this.gameState = 'menu';
        this.showMenu();
    }
    
    nextLevel() {
        this.currentLevel++;
        this.saveGameData();
        this.startGame();
    }
    
    retryLevel() {
        this.goalsScored = 0;
        this.earnedCoinsThisLevel = 0;
        this.startGame();
    }
    
    resetPosition() {
        this.player.x = 100;
        this.player.y = this.height / 2;
        this.player.hasBall = true;
        
        this.ball.x = this.player.x;
        this.ball.y = this.player.y;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.isMoving = false;
        
        this.addParticles(this.player.x, this.player.y, '#4caf50', 15);
    }
    
    shoot() {
        if (!this.player.hasBall) return;
        
        const dx = this.mouse.x - this.player.x;
        const dy = this.mouse.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        
        if (dist < 10) return;
        
        const holdTime = Math.min(Date.now() - this.mouse.shootStart, 1500);
        const powerPercent = holdTime / 1500;
        
        const basePower = 8;
        const maxExtraPower = this.skills.power.level * 2;
        const shootPower = basePower + (maxExtraPower * powerPercent);
        
        this.ball.vx = (dx / dist) * shootPower;
        this.ball.vy = (dy / dist) * shootPower;
        this.ball.isMoving = true;
        this.player.hasBall = false;
        
        this.addParticles(this.ball.x, this.ball.y, '#ffffff', 8);
    }
    
    autoShoot() {
        if (!this.player.hasBall) return;
        
        const targetX = this.width - 50;
        const targetY = this.height / 2;
        
        const dx = targetX - this.player.x;
        const dy = (targetY - 50) + Math.random() * 100 - this.player.y;
        const dist = Math.hypot(dx, dy);
        
        const basePower = 8;
        const maxExtraPower = this.skills.power.level * 2;
        const shootPower = basePower + maxExtraPower * 0.5;
        
        this.ball.vx = (dx / dist) * shootPower;
        this.ball.vy = (dy / dist) * shootPower;
        this.ball.isMoving = true;
        this.player.hasBall = false;
        
        this.addParticles(this.ball.x, this.ball.y, '#ffffff', 8);
    }
    
    addParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                radius: 2 + Math.random() * 4,
                color: color,
                life: 1.0
            });
        }
    }
    
    update(deltaTime) {
        if (this.gameState !== 'playing') return;
        
        this.updateSkillCooldowns(deltaTime);
        
        if (this.mouse.down && this.isShooting) {
            const holdTime = Math.min(Date.now() - this.mouse.shootStart, 1500);
            this.shootPower = (holdTime / 1500) * 100;
        }
        
        if (this.player.hasBall) {
            const speed = this.skills.speed.active ? this.player.speed * 2 : this.player.speed;
            
            const dx = this.mouse.x - this.player.x;
            const dy = this.mouse.y - this.player.y;
            const dist = Math.hypot(dx, dy);
            
            if (dist > 5) {
                this.player.x += (dx / dist) * speed;
                this.player.y += (dy / dist) * speed;
            }
            
            this.player.x = Math.max(this.player.radius, Math.min(this.width - this.player.radius, this.player.x));
            this.player.y = Math.max(this.player.radius, Math.min(this.height - this.player.radius, this.player.y));
            
            this.ball.x = this.player.x + (this.player.radius + this.ball.radius + 5);
            this.ball.y = this.player.y;
        }
        
        if (this.ball.isMoving) {
            this.ball.x += this.ball.vx;
            this.ball.y += this.ball.vy;
            
            this.ball.vx *= 0.995;
            this.ball.vy *= 0.995;
            
            if (this.ball.y - this.ball.radius < 0) {
                this.ball.y = this.ball.radius;
                this.ball.vy = -this.ball.vy * 0.8;
            }
            if (this.ball.y + this.ball.radius > this.height) {
                this.ball.y = this.height - this.ball.radius;
                this.ball.vy = -this.ball.vy * 0.8;
            }
            
            if (this.ball.x - this.ball.radius < 0) {
                this.ball.x = this.ball.radius;
                this.ball.vx = -this.ball.vx * 0.8;
            }
            
            if (this.ball.x + this.ball.radius > this.width) {
                if (this.checkGoal()) {
                    return;
                }
                this.ball.x = this.width - this.ball.radius;
                this.ball.vx = -this.ball.vx * 0.8;
            }
            
            const speed = Math.hypot(this.ball.vx, this.ball.vy);
            if (speed < 1) {
                this.ball.isMoving = false;
            }
            
            for (const defender of this.defenders) {
                const dist = Math.hypot(this.ball.x - defender.x, this.ball.y - defender.y);
                if (dist < this.ball.radius + defender.radius) {
                    const nx = (this.ball.x - defender.x) / dist;
                    const ny = (this.ball.y - defender.y) / dist;
                    
                    const dot = this.ball.vx * nx + this.ball.vy * ny;
                    this.ball.vx -= 1.5 * dot * nx;
                    this.ball.vy -= 1.5 * dot * ny;
                    
                    this.ball.x = defender.x + nx * (this.ball.radius + defender.radius + 2);
                    this.ball.y = defender.y + ny * (this.ball.radius + defender.radius + 2);
                    
                    this.addParticles(this.ball.x, this.ball.y, '#ff6b6b', 5);
                }
            }
            
            if (!this.player.hasBall) {
                const distToPlayer = Math.hypot(this.ball.x - this.player.x, this.ball.y - this.player.y);
                if (distToPlayer < this.ball.radius + this.player.radius && speed < 3) {
                    this.player.hasBall = true;
                    this.ball.isMoving = false;
                    this.ball.vx = 0;
                    this.ball.vy = 0;
                }
            }
        }
        
        for (const defender of this.defenders) {
            const distToPlayer = Math.hypot(this.player.x - defender.x, this.player.y - defender.y);
            const detectionRange = 200;
            
            if (distToPlayer < detectionRange && this.player.hasBall) {
                defender.chasing = true;
                const dx = this.player.x - defender.x;
                const dy = this.player.y - defender.y;
                const dist = Math.hypot(dx, dy);
                
                if (dist > 0) {
                    defender.x += (dx / dist) * defender.speed;
                    defender.y += (dy / dist) * defender.speed;
                }
            } else {
                defender.chasing = false;
                defender.y += defender.speed * defender.direction * 0.5;
                
                if (defender.y > defender.patrolY + defender.patrolRange) {
                    defender.direction = -1;
                } else if (defender.y < defender.patrolY - defender.patrolRange) {
                    defender.direction = 1;
                }
            }
            
            defender.x = Math.max(defender.radius + 50, Math.min(this.width - defender.radius - 50, defender.x));
            defender.y = Math.max(defender.radius, Math.min(this.height - defender.radius, defender.y));
            
            if (this.player.hasBall && distToPlayer < this.player.radius + defender.radius) {
                if (this.skills.shield.active) {
                    const dx = defender.x - this.player.x;
                    const dy = defender.y - this.player.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > 0) {
                        defender.x += (dx / dist) * 30;
                        defender.y += (dy / dist) * 30;
                    }
                    this.addParticles(this.player.x, this.player.y, '#00ffff', 10);
                } else {
                    const dribbleBonus = this.skills.dribble.level * 0.1;
                    const evadeChance = 0.1 + dribbleBonus;
                    
                    if (Math.random() < evadeChance) {
                        const angle = Math.random() * Math.PI * 2;
                        this.player.x += Math.cos(angle) * 30;
                        this.player.y += Math.sin(angle) * 30;
                        this.ball.x = this.player.x;
                        this.ball.y = this.player.y;
                        this.addParticles(this.player.x, this.player.y, '#ffff00', 8);
                    } else {
                        this.gameOver();
                        return;
                    }
                }
            }
        }
        
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.02;
            p.vx *= 0.98;
            p.vy *= 0.98;
            
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    checkGoal() {
        const ballCenterX = this.ball.x;
        const ballCenterY = this.ball.y;
        
        if (ballCenterX + this.ball.radius >= this.goal.x &&
            ballCenterY >= this.goal.y &&
            ballCenterY <= this.goal.y + this.goal.height) {
            
            this.goalsScored++;
            
            const baseCoins = 50;
            const levelBonus = this.currentLevel * 10;
            const luckBonus = this.skills.luck.level * 15;
            const earnedCoins = baseCoins + levelBonus + luckBonus;
            
            this.coins += earnedCoins;
            this.earnedCoinsThisLevel += earnedCoins;
            
            this.saveGameData();
            this.updateCoinsDisplay();
            
            this.addParticles(ballCenterX, ballCenterY, '#ffd700', 30);
            this.addParticles(ballCenterX, ballCenterY, '#4caf50', 20);
            
            if (this.goalsScored >= this.goalsNeeded) {
                this.levelComplete();
            } else {
                this.resetPosition();
                this.updateHUD();
            }
            
            return true;
        }
        
        return false;
    }
    
    levelComplete() {
        this.gameState = 'levelComplete';
        
        const statsDiv = document.getElementById('resultStats');
        statsDiv.innerHTML = `
            <p>🎉 关卡 ${this.currentLevel} 完成！</p>
            <p class="highlight">+${this.earnedCoinsThisLevel} 金币</p>
            <p>总金币: ${this.coins}</p>
        `;
        
        document.getElementById('levelCompleteScreen').classList.remove('hidden');
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        
        this.addParticles(this.player.x, this.player.y, '#ff0000', 30);
        
        const statsDiv = document.getElementById('gameOverStats');
        statsDiv.innerHTML = `
            <p>被防守球员抢断了！</p>
            <p>关卡: ${this.currentLevel}</p>
            <p>进球: ${this.goalsScored}/${this.goalsNeeded}</p>
        `;
        
        document.getElementById('gameOverScreen').classList.remove('hidden');
    }
    
    updateHUD() {
        document.getElementById('levelDisplay').textContent = this.currentLevel;
        document.getElementById('goalsDisplay').textContent = `${this.goalsScored}/${this.goalsNeeded}`;
        document.getElementById('coinsDisplay').textContent = this.coins;
    }
    
    render() {
        this.ctx.fillStyle = '#2d5a27';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.lineWidth = 2;
        
        this.ctx.beginPath();
        this.ctx.moveTo(this.width / 2, 0);
        this.ctx.lineTo(this.width / 2, this.height);
        this.ctx.stroke();
        
        this.ctx.beginPath();
        this.ctx.arc(this.width / 2, this.height / 2, 60, 0, Math.PI * 2);
        this.ctx.stroke();
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.fillRect(0, this.height / 2 - 80, 40, 160);
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.beginPath();
        this.ctx.ellipse(40, this.height / 2, 40, 80, 0, -Math.PI / 2, Math.PI / 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.fillRect(this.goal.x, this.goal.y, this.goal.width, this.goal.height);
        
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(this.goal.x, this.goal.y, this.goal.width, this.goal.height);
        
        if (this.player.hasBall && this.isShooting && this.shootPower > 0) {
            this.ctx.strokeStyle = `rgba(255, ${255 - this.shootPower * 2.55}, 0, 0.8)`;
            this.ctx.lineWidth = 3;
            this.ctx.setLineDash([5, 5]);
            this.ctx.beginPath();
            this.ctx.moveTo(this.player.x, this.player.y);
            this.ctx.lineTo(this.mouse.x, this.mouse.y);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }
        
        for (const defender of this.defenders) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.beginPath();
            this.ctx.ellipse(defender.x, defender.y + defender.radius - 3, defender.radius, defender.radius * 0.3, 0, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.fillStyle = '#3498db';
            this.ctx.beginPath();
            this.ctx.arc(defender.x, defender.y, defender.radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.strokeStyle = '#2980b9';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            if (defender.chasing) {
                this.ctx.fillStyle = '#e74c3c';
                this.ctx.font = 'bold 12px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('!', defender.x, defender.y - defender.radius - 5);
            }
        }
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(this.player.x, this.player.y + this.player.radius - 3, this.player.radius, this.player.radius * 0.3, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        if (this.skills.shield.active) {
            this.ctx.strokeStyle = 'rgba(0, 255, 255, 0.5)';
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.arc(this.player.x, this.player.y, this.player.radius + 15, 0, Math.PI * 2);
            this.ctx.stroke();
        }
        
        if (this.skills.speed.active) {
            for (let i = 0; i < 3; i++) {
                const alpha = 0.3 - i * 0.1;
                this.ctx.fillStyle = `rgba(255, 255, 0, ${alpha})`;
                this.ctx.beginPath();
                this.ctx.arc(this.player.x - (i + 1) * 10, this.player.y, this.player.radius * (1 - i * 0.1), 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
        
        const playerColor = this.playerSkins[this.selectedPlayerSkin].color;
        this.ctx.fillStyle = playerColor;
        this.ctx.beginPath();
        this.ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.strokeStyle = this.darkenColor(playerColor, 30);
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(this.player.x - 6, this.player.y - 5, 4, 0, Math.PI * 2);
        this.ctx.arc(this.player.x + 6, this.player.y - 5, 4, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#000000';
        this.ctx.beginPath();
        this.ctx.arc(this.player.x - 5, this.player.y - 5, 2, 0, Math.PI * 2);
        this.ctx.arc(this.player.x + 7, this.player.y - 5, 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.drawBall();
        
        for (const p of this.particles) {
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1.0;
        
        if (this.gameState === 'playing' && this.isShooting) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(this.powerBar.x, this.powerBar.y, this.powerBar.width, this.powerBar.height);
            
            const powerWidth = (this.shootPower / this.powerBar.max) * this.powerBar.width;
            const gradient = this.ctx.createLinearGradient(this.powerBar.x, 0, this.powerBar.x + powerWidth, 0);
            gradient.addColorStop(0, '#4caf50');
            gradient.addColorStop(0.5, '#ff9800');
            gradient.addColorStop(1, '#f44336');
            
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(this.powerBar.x, this.powerBar.y, powerWidth, this.powerBar.height);
            
            this.ctx.strokeStyle = '#ffffff';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(this.powerBar.x, this.powerBar.y, this.powerBar.width, this.powerBar.height);
            
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 12px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('蓄力', this.powerBar.x + this.powerBar.width / 2, this.powerBar.y - 5);
        }
    }
    
    drawBall() {
        const ball = this.ball;
        const ballSkin = this.ballSkins[this.selectedBallSkin];
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(ball.x, ball.y + ball.radius - 2, ball.radius, ball.radius * 0.3, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        switch(ballSkin.pattern) {
            case 'classic':
                this.ctx.fillStyle = '#ffffff';
                this.ctx.beginPath();
                this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.fillStyle = '#333333';
                const rotation = ball.isMoving ? Date.now() / 100 : 0;
                for (let i = 0; i < 5; i++) {
                    const angle = (i / 5) * Math.PI * 2 + rotation;
                    const px = ball.x + Math.cos(angle) * ball.radius * 0.6;
                    const py = ball.y + Math.sin(angle) * ball.radius * 0.6;
                    
                    this.ctx.beginPath();
                    for (let j = 0; j < 5; j++) {
                        const pa = (j / 5) * Math.PI * 2;
                        const pr = ball.radius * 0.25;
                        if (j === 0) {
                            this.ctx.moveTo(px + Math.cos(pa) * pr, py + Math.sin(pa) * pr);
                        } else {
                            this.ctx.lineTo(px + Math.cos(pa) * pr, py + Math.sin(pa) * pr);
                        }
                    }
                    this.ctx.closePath();
                    this.ctx.fill();
                }
                break;
                
            case 'flame':
                const flameGradient = this.ctx.createRadialGradient(
                    ball.x - ball.radius * 0.3, ball.y - ball.radius * 0.3, 0,
                    ball.x, ball.y, ball.radius
                );
                flameGradient.addColorStop(0, '#ffff00');
                flameGradient.addColorStop(0.5, '#ff6b35');
                flameGradient.addColorStop(1, '#d32f2f');
                
                this.ctx.fillStyle = flameGradient;
                this.ctx.beginPath();
                this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
                this.ctx.fill();
                break;
                
            case 'lightning':
                this.ctx.fillStyle = '#4ecdc4';
                this.ctx.beginPath();
                this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.strokeStyle = '#ffffff';
                this.ctx.lineWidth = 2;
                this.ctx.beginPath();
                this.ctx.moveTo(ball.x - 5, ball.y - ball.radius + 3);
                this.ctx.lineTo(ball.x + 3, ball.y - 3);
                this.ctx.lineTo(ball.x - 3, ball.y + 5);
                this.ctx.lineTo(ball.x + 5, ball.y + ball.radius - 3);
                this.ctx.stroke();
                break;
                
            case 'rainbow':
                const rainbow = ['#ff0000', '#ff7f00', '#ffff00', '#00ff00', '#0000ff', '#8b00ff'];
                const sliceAngle = (Math.PI * 2) / rainbow.length;
                
                rainbow.forEach((color, i) => {
                    this.ctx.fillStyle = color;
                    this.ctx.beginPath();
                    this.ctx.moveTo(ball.x, ball.y);
                    this.ctx.arc(ball.x, ball.y, ball.radius, i * sliceAngle, (i + 1) * sliceAngle);
                    this.ctx.closePath();
                    this.ctx.fill();
                });
                break;
                
            case 'diamond':
                const diamondGradient = this.ctx.createRadialGradient(
                    ball.x - ball.radius * 0.4, ball.y - ball.radius * 0.4, 0,
                    ball.x, ball.y, ball.radius
                );
                diamondGradient.addColorStop(0, '#ffffff');
                diamondGradient.addColorStop(0.3, '#a8edea');
                diamondGradient.addColorStop(1, '#6dd5ed');
                
                this.ctx.fillStyle = diamondGradient;
                this.ctx.beginPath();
                this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                this.ctx.beginPath();
                this.ctx.arc(ball.x - ball.radius * 0.3, ball.y - ball.radius * 0.3, ball.radius * 0.3, 0, Math.PI * 2);
                this.ctx.fill();
                break;
                
            case 'blackhole':
                const blackholeGradient = this.ctx.createRadialGradient(
                    ball.x, ball.y, 0,
                    ball.x, ball.y, ball.radius
                );
                blackholeGradient.addColorStop(0, '#000000');
                blackholeGradient.addColorStop(0.7, '#2c3e50');
                blackholeGradient.addColorStop(1, '#34495e');
                
                this.ctx.fillStyle = blackholeGradient;
                this.ctx.beginPath();
                this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.strokeStyle = '#9b59b6';
                this.ctx.lineWidth = 1;
                const time = Date.now() / 500;
                for (let i = 0; i < 3; i++) {
                    const ringRadius = ball.radius * (0.4 + i * 0.2);
                    this.ctx.beginPath();
                    this.ctx.arc(ball.x, ball.y, ringRadius, time + i, time + i + Math.PI);
                    this.ctx.stroke();
                }
                break;
        }
        
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        this.ctx.stroke();
    }
    
    darkenColor(color, amount) {
        const hex = color.replace('#', '');
        const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - amount);
        const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - amount);
        const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - amount);
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    
    gameLoop(currentTime = performance.now()) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        if (this.gameState === 'playing') {
            this.update(deltaTime);
        }
        
        this.render();
        this.updateHUD();
        
        this.animationId = requestAnimationFrame((t) => this.gameLoop(t));
    }
}

const game = new FootballGame();
