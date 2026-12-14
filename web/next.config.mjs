export default {
  async rewrites() {
    return [
      {
        source: "/api/progress",
        destination: "http://127.0.0.1:18086/api/progress",
      },
    ];
  },
};
