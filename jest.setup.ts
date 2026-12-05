// AsyncStorage is a native module; tests run against the in-memory mock the library ships.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
