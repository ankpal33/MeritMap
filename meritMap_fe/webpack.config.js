
const path = require("path");
const webpack = require("webpack");
const dotenv = require("dotenv");
const HtmlWebpackPlugin = require("html-webpack-plugin");

// Load meritMap_fe/.env if present (a missing file is fine). dotenv never overrides variables
// that are already set in the real environment.
dotenv.config({ path: path.resolve(__dirname, ".env"), quiet: true });

// Browser-exposed configuration. This is an explicit ALLOWLIST: only these three names are ever
// read, and each becomes a compile-time constant. `process.env` itself is never exposed, so no
// other variable (secrets, service-role keys, tooling variables) can reach the bundle.
// Anything placed here is public in the shipped JavaScript. Never add a secret to this list.
// Unset or blank values become "" so the build works without a local .env.
const publicEnv = (name) => (process.env[name] || "").trim();

module.exports = {
  entry: "./src/index.tsx",

  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "bundle.[contenthash].js",
    clean: true,
    publicPath: "/"
  },

  resolve: {
    extensions: [".tsx", ".ts", ".js"]
  },

  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: "ts-loader",
        exclude: /node_modules/
      },
      {
        test: /\.css$/,
        use: ["style-loader", "css-loader"]
      }
    ]
  },

  plugins: [
    new webpack.DefinePlugin({
      __SUPABASE_URL__: JSON.stringify(publicEnv("SUPABASE_URL")),
      __SUPABASE_PUBLISHABLE_KEY__: JSON.stringify(publicEnv("SUPABASE_PUBLISHABLE_KEY")),
      __API_BASE_URL__: JSON.stringify(publicEnv("API_BASE_URL"))
    }),
    new HtmlWebpackPlugin({
      template: "./public/index.html"
    })
  ],

  devServer: {
    port: 3000,
    historyApiFallback: true,
    hot: true,
    open: true
  },

  mode: "development"
};
