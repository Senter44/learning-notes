// ============================================================
// public/js/inspector.js — Shared HTTP Request/Response Inspector
// ============================================================
// This utility class is available on every page.
// It provides a clean way to display HTTP exchanges in the
// Inspector panels, making it easy to see exactly what's
// happening at the network level.
//
// Usage:
//   const http = new Inspector('req-display', 'res-display');
//   const result = await http.fetch('/api/endpoint', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ username: 'alice' })
//   });
// ============================================================

class Inspector {
  /**
   * @param {string} reqId - ID of the <pre> element for request display
   * @param {string} resId - ID of the <pre> element for response display
   */
  constructor(reqId, resId) {
    this.req = document.getElementById(reqId);
    this.res = document.getElementById(resId);
  }

  /**
   * Render a request in the request pane
   * @param {object} opts - { method, url, headers, body }
   */
  request({ method = 'GET', url, headers = {}, body = null }) {
    const lines = [
      `${method} ${url} HTTP/1.1`,
      `Host: localhost:3002`,
    ];

    for (const [k, v] of Object.entries(headers)) {
      lines.push(`${k}: ${v}`);
    }

    if (body) {
      lines.push('');
      lines.push(typeof body === 'string' ? body : JSON.stringify(body, null, 2));
    }

    if (this.req) this.req.textContent = lines.join('\n');
  }

  /**
   * Render a response in the response pane
   * @param {object} opts - { status, statusText, headers, body }
   */
  response({ status, statusText, headers = {}, body }) {
    const lines = [`HTTP/1.1 ${status} ${statusText}`];

    const headerEntries = headers instanceof Headers
      ? [...headers.entries()]
      : Object.entries(headers);

    for (const [k, v] of headerEntries) {
      lines.push(`${k}: ${v}`);
    }

    lines.push('');
    lines.push(typeof body === 'string' ? body : JSON.stringify(body, null, 2));

    if (this.res) this.res.textContent = lines.join('\n');
  }

  /**
   * Perform a fetch request and automatically populate both panes.
   *
   * @param {string} url
   * @param {object} options - Standard fetch options
   * @returns {{ ok: boolean, status: number, data: any }}
   */
  async fetch(url, options = {}) {
    const method  = options.method || 'GET';
    const headers = options.headers || {};

    // Parse body for display (don't modify original)
    let bodyForDisplay = null;
    if (options.body) {
      try {
        bodyForDisplay = JSON.parse(options.body);
      } catch (_) {
        bodyForDisplay = options.body;
      }
    }

    // Show the request we're about to make
    this.request({ method, url, headers, body: bodyForDisplay });

    let res;
    try {
      res = await window.fetch(url, options);
    } catch (networkError) {
      if (this.res) {
        this.res.textContent = `Network Error: ${networkError.message}\n\nIs the server running on port 3002?`;
      }
      return { ok: false, status: 0, data: null, error: networkError.message };
    }

    // Parse response body
    let resBody;
    const resClone = res.clone();
    try {
      resBody = await resClone.json();
    } catch (_) {
      resBody = await res.text();
    }

    // Collect response headers
    const resHeaders = {};
    res.headers.forEach((v, k) => { resHeaders[k] = v; });

    // Show the response
    this.response({
      status:     res.status,
      statusText: res.statusText,
      headers:    resHeaders,
      body:       resBody,
    });

    return {
      ok:     res.ok,
      status: res.status,
      data:   resBody,
    };
  }
}

// Also expose a simple global helper for pages that don't use the class
window.Inspector = Inspector;
