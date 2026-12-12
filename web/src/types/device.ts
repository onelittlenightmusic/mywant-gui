export interface BrowserDevice {
  id: string;
  name: string;
  lastSeen: number; // Unix ms
}

export interface DeviceGuiState {
  devices?: BrowserDevice[];
  activeLocationDevice?: string;
  /** Devices that take browser work, whichever asks first; empty means any. */
  browserDevices?: string[];
  /** The first of browserDevices — for a client that knows only one. */
  homeBrowserDevice?: string;
  locationWantId?: string;
  /** Devices that do not show a want's notices as their notifications. */
  noticesOff?: string[];
}
