// app.config.js
module.exports = ({ config }) => {
  const GOOGLE_SERVICES_FILE = process.env.GOOGLE_SERVICES_JSON; // ✅ fallback 제거

  return {
    expo: {
      owner: "odoomak",
      name: "RoomDiary",
      slug: "roomdiary",
      version: "1.0.0",
      orientation: "portrait",
      icon: "./assets/icon.png",
      userInterfaceStyle: "light",
      splash: {
        image: "./assets/splash-icon.png",
        resizeMode: "contain",
        backgroundColor: "#ffffff",
      },
      assetBundlePatterns: ["**/*"],
      ios: {
        supportsTablet: true,
        bundleIdentifier: "com.odoomak.roomdiary",
        infoPlist: { ITSAppUsesNonExemptEncryption: false },
      },
      android: {
        package: "com.odoomak.roomdiary",
        adaptiveIcon: {
          foregroundImage: "./assets/adaptive-icon.png",
          backgroundColor: "#FFFFFF",
        },
        googleServicesFile: GOOGLE_SERVICES_FILE, // ✅ 시크릿 경로만 사용
      },
      web: { favicon: "./assets/favicon.png" },
      scheme: "roomdiary",
      plugins: [
        "@react-native-firebase/app",
        "@react-native-firebase/auth",
        "@react-native-google-signin/google-signin",
        "expo-notifications",     
        
      ],
      extra: {
        eas: { projectId: "ebcf698a-ae44-4980-b34b-660ab964cd78" },
      },
    },
  };
};