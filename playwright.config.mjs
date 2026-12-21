import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./tests',
  testMatch:'**/*.spec.mjs',
  workers:1,
  timeout:45000,
  use:{
    baseURL:'http://127.0.0.1:3911',
    viewport:{width:1360,height:860},
    launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{},
    screenshot:'only-on-failure',
  },
  webServer:{
    command:'npm run serve',
    env:{PORT:'3911',DB_FILE:':memory:'},
    url:'http://127.0.0.1:3911/api/health',
  }
});
