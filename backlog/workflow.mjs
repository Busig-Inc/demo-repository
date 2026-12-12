export function backlogWorkflow() {
  const credentials = { httpHeaderAuth: { id: 'baf-internal-bridge', name: 'Backlog internal bridge' } };
  return {
    id: 'baf-shared-backlog', name: 'Общий бэклог · GitHub Pages', active: false,
    settings: { executionOrder: 'v1', saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false, executionTimeout: 30 },
    nodes: [
      { id: 'baf-webhook', name: 'Backlog request', type: 'n8n-nodes-base.webhook', typeVersion: 2, position: [0, 0], webhookId: '4bfddf6f-d89c-420b-871c-599ecafc301a', credentials,
        parameters: { httpMethod: 'POST', path: 'backlog-sync', authentication: 'headerAuth', responseMode: 'lastNode', responseData: 'firstEntryJson', options: {} } },
      { id: 'baf-storage', name: 'Shared SQLite state', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [250, 0], credentials,
        parameters: { method: 'POST', url: 'http://127.0.0.1:5687/internal', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json', jsonBody: '={{ $json.body }}', options: { timeout: 20000 } } },
    ],
    connections: { 'Backlog request': { main: [[{ node: 'Shared SQLite state', type: 'main', index: 0 }]] } },
  };
}
