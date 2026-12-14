const CONFIG = {
  BASE_URL: "https://migrane-paincare-qz3l.onrender.com/",
  HEADER: {
    Authorization:localStorage.getItem('access_token')
    ? { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
    : {},
  },
};

export default CONFIG;
