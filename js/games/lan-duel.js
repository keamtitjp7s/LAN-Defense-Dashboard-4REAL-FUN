/**
 * Mini-Game 2: LAN Duel - 2-Player Real-Time Cyber Duel
 */
class LanDuelGame {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.role = 'defender'; // 'defender' or 'intruder'
    this.state = {
      defender_score: 0,
      intruder_score: 0,
      last_action: 'Game initialized.',
      board: { defender_nodes: [], intruder_nodes: [] }
    };

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.animate();
  }

  resize() {
    const parent = this.canvas.parentElement;
    this.canvas.width = parent.clientWidth;
    this.canvas.height = parent.clientHeight || 350;
  }

  setRole(newRole) {
    this.role = newRole;
  }

  updateState(newState) {
    if (newState) {
      this.state = newState;
    }
  }

  placeNode(nodeType) {
    if (!window.app) return;
    window.app.apiCall('update_duel_game', {
      game_action: 'place_node',
      role: this.role,
      node_type: nodeType
    }).then(res => {
      if (res.status === 'success') {
        this.state = res.data;
      }
    });
  }

  resetGame() {
    if (!window.app) return;
    window.app.apiCall('update_duel_game', { game_action: 'reset' }).then(res => {
      if (res.status === 'success') {
        this.state = res.data;
      }
    });
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Split Canvas into Defender Zone (Left) and Intruder Zone (Right)
    const midX = this.canvas.width / 2;

    // Defender Territory
    this.ctx.fillStyle = 'rgba(6, 182, 212, 0.05)';
    this.ctx.fillRect(0, 0, midX, this.canvas.height);

    // Intruder Territory
    this.ctx.fillStyle = 'rgba(239, 68, 68, 0.05)';
    this.ctx.fillRect(midX, 0, midX, this.canvas.height);

    // Divider Line
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    this.ctx.setLineDash([6, 6]);
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(midX, 0);
    this.ctx.lineTo(midX, this.canvas.height);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // Headers
    this.ctx.font = 'bold 13px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = '#06b6d4';
    this.ctx.fillText(`DEFENDER GRID (SCORE: ${this.state.defender_score || 0})`, midX / 2, 25);

    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillText(`INTRUDER GRID (SCORE: ${this.state.intruder_score || 0})`, midX + midX / 2, 25);

    // Render Defender Nodes
    const defNodes = this.state.board?.defender_nodes || [];
    defNodes.forEach(node => {
      const nx = (node.x / 100) * (midX - 30) + 15;
      const ny = (node.y / 100) * (this.canvas.height - 60) + 40;

      this.ctx.fillStyle = '#10b981';
      this.ctx.shadowColor = '#10b981';
      this.ctx.shadowBlur = 12;
      this.ctx.beginPath();
      this.ctx.arc(nx, ny, 10, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;

      this.ctx.fillStyle = '#fff';
      this.ctx.font = '9px monospace';
      this.ctx.fillText(node.type.toUpperCase(), nx, ny - 14);
    });

    // Render Intruder Nodes
    const intNodes = this.state.board?.intruder_nodes || [];
    intNodes.forEach(node => {
      const nx = midX + (node.x / 100) * (midX - 30) + 15;
      const ny = (node.y / 100) * (this.canvas.height - 60) + 40;

      this.ctx.fillStyle = '#ef4444';
      this.ctx.shadowColor = '#ef4444';
      this.ctx.shadowBlur = 12;
      this.ctx.beginPath();
      this.ctx.arc(nx, ny, 10, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;

      this.ctx.fillStyle = '#fff';
      this.ctx.font = '9px monospace';
      this.ctx.fillText(node.type.toUpperCase(), nx, ny - 14);
    });

    // Status Banner
    this.ctx.fillStyle = '#1e293b';
    this.ctx.fillRect(0, this.canvas.height - 30, this.canvas.width, 30);

    this.ctx.fillStyle = '#f3f4f6';
    this.ctx.font = '11px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`STATUS: ${this.state.last_action || 'Standing by'}`, this.canvas.width / 2, this.canvas.height - 10);

    requestAnimationFrame(() => this.animate());
  }
}
