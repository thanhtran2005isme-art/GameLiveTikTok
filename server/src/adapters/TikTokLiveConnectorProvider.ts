import type { TikTokConnectionFactory, TikTokLiveConnection } from './TikTokAdapter.js';

const CONNECTOR_PACKAGE = 'tiktok-live-connector';

interface ConnectorModule {
  TikTokLiveConnection?: new (
    username: string,
    options?: Record<string, unknown>,
  ) => TikTokLiveConnection;
}

/**
 * Optional runtime bridge. The AGPL-3.0-only package is deliberately not a
 * project dependency until the owner accepts its licensing implications.
 */
export const createTikTokLiveConnection: TikTokConnectionFactory = async (username) => {
  const connectorModule = await import(CONNECTOR_PACKAGE) as unknown as ConnectorModule;
  if (typeof connectorModule.TikTokLiveConnection !== 'function') {
    const error = new Error('TikTok connector export is missing') as Error & { code: string };
    error.code = 'TIKTOK_CONNECTOR_EXPORT_MISSING';
    throw error;
  }
  return new connectorModule.TikTokLiveConnection(username, {
    processInitialData: true,
    fetchRoomInfoOnConnect: true,
    enableExtendedGiftInfo: false,
    wsClientOptions: { handshakeTimeout: 15_000 },
  });
};
