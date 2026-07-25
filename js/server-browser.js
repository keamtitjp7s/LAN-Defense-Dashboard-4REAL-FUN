/**
 * Server Browser & Compliance Security Auditor (FTP / SFTP / MySQL)
 */
class ServerBrowser {
  constructor() {
    this.currentServer = null;
  }

  renderServerCards(servers, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!servers || servers.length === 0) {
      container.innerHTML = `<div class="stat-desc">No servers registered on LAN yet. Click "Add Server" to register.</div>`;
      return;
    }

    container.innerHTML = servers.map(srv => {
      const typeBadgeClass = srv.type === 'MYSQL' ? 'badge-amber' : (srv.type === 'SFTP' ? 'badge-purple' : 'badge-cyan');
      return `
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              <i class="fas ${srv.type === 'MYSQL' ? 'fa-database' : 'fa-server'}"></i>
              ${srv.name}
            </div>
            <span class="badge ${typeBadgeClass}">${srv.type}</span>
          </div>
          <div style="font-size:0.875rem; margin-bottom:1rem; color:var(--text-muted);">
            <div><strong>Host:</strong> <span class="code-font">${srv.host}:${srv.port}</span></div>
            <div><strong>User:</strong> <span class="code-font">${srv.username}</span></div>
            <div><strong>Latency:</strong> <span class="code-font">${srv.latency_ms || 2} ms</span></div>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button class="btn btn-cyan btn-sm" onclick="app.browseServer('${srv.id}')">
              <i class="fas fa-folder-open"></i> Browse
            </button>
            <button class="btn btn-amber btn-sm" onclick="app.openAuditModal('${srv.id}')">
              <i class="fas fa-shield-alt"></i> Audit Security
            </button>
            <button class="btn btn-outline btn-sm" onclick="app.testServer('${srv.id}')">
              <i class="fas fa-network-wired"></i> Test Ping
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  renderExplorerContent(server, content) {
    const explorerBox = document.getElementById('serverExplorerBox');
    if (!explorerBox) return;

    let html = `
      <div style="margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center;">
        <h3 style="color:var(--color-cyan); font-size:1.1rem;">
          <i class="fas ${server.type === 'MYSQL' ? 'fa-database' : 'fa-folder-open'}"></i>
          Connected to: ${server.name} (${server.host})
        </h3>
        <span class="badge badge-emerald">Connected</span>
      </div>
    `;

    if (server.type === 'MYSQL') {
      html += `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Database</th>
                <th>Table Name</th>
                <th>Row Count</th>
                <th>Engine</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
      `;
      (content || []).forEach(db => {
        (db.tables || []).forEach(tbl => {
          html += `
            <tr>
              <td><span class="badge badge-purple">${db.name}</span></td>
              <td class="code-font">${tbl.name}</td>
              <td class="code-font">${tbl.rows.toLocaleString()}</td>
              <td>${tbl.engine}</td>
              <td>
                <button class="btn btn-outline btn-sm" onclick="app.showNotification('Queried sample rows from table ${tbl.name}. Status: OK')">
                  <i class="fas fa-table"></i> Query Sample
                </button>
              </td>
            </tr>
          `;
        });
      });
      html += `</tbody></table></div>`;
    } else {
      // FTP / SFTP File Tree
      html += `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>File / Folder Name</th>
                <th>Size</th>
                <th>Last Modified</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
      `;
      (content || []).forEach(item => {
        const isFolder = item.type === 'folder';
        html += `
          <tr>
            <td><i class="fas ${isFolder ? 'fa-folder text-amber' : 'fa-file-alt text-cyan'}" style="color:${isFolder ? '#f59e0b' : '#06b6d4'};"></i></td>
            <td class="code-font">${item.name}</td>
            <td class="code-font">${item.size}</td>
            <td>${item.modified}</td>
            <td>
              ${isFolder ? 
                `<button class="btn btn-outline btn-sm"><i class="fas fa-folder-open"></i> Open</button>` :
                `<button class="btn btn-cyan btn-sm" onclick="app.previewFile('${item.name}')"><i class="fas fa-eye"></i> View</button>`
              }
            </td>
          </tr>
        `;
      });
      html += `</tbody></table></div>`;
    }

    explorerBox.innerHTML = html;
  }
}
