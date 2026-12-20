export default [
  {
    // Match an rclone endpoint and its subpaths, but not Angular lazy chunks
    // such as `/backend.routes-*.js` that happen to share an endpoint prefix.
    context: [
      "^/(job|cache|options|core|fscache|debug|config|operations|backend|mount|vfs|sync|rc|pluginsctl)(?:[/?]|$)",
    ],
    target: "http://127.0.0.1:5572",
    secure: false,
  },
];
