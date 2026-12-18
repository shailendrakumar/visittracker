import NetInfo from '@react-native-community/netinfo';

type ConnectivityListener = (isConnected: boolean) => void;

/**
 * Wraps NetInfo so the rest of the app depends on an interface, not the
 * library directly. A visit is considered "online" only when the device is
 * connected AND the internet is reachable.
 */
export class NetworkService {
  async isConnected(): Promise<boolean> {
    const state = await NetInfo.fetch();
    return state.isConnected === true && state.isInternetReachable !== false;
  }

  addConnectivityListener(listener: ConnectivityListener): () => void {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const connected = state.isConnected === true && state.isInternetReachable !== false;
      listener(connected);
    });
    return () => {
      unsubscribe();
    };
  }
}

export const networkService = new NetworkService();
