import axios from "axios";

const API = import.meta.env.VITE_API_URL || "https://cachex-cluster.duckdns.org/api";

export const getClusterNodes = () => {
  return axios.get(`${API}/cluster/nodes`);
};

export const getClusterStats = () => {
  return axios.get(`${API}/cluster/stats`);
};

export const getClusterEvents = () => {
  return axios.get(`${API}/cluster/events`);
};

export const getTopKeys = () => {
  return axios.get(`${API}/cluster/topkeys`);
};

export const getRoutingInfo = (key) => {
  return axios.get(`${API}/routing/${key}`);
};

export const setCacheKey = ({ key, value, ttl }) => {
  return axios.post(`${API}/cache/set`, {
    key,
    value,
    ttl,
  });
};

export const getCacheKey = (key) => {
  return axios.get(`${API}/cache/get/${key}`);
};

export const deleteCacheKey = (key) => {
  return axios.delete(`${API}/cache/delete/${key}`);
};

export const killClusterNode = (node) => {
  return axios.post(`${API}/cluster/kill/${node}`);
};

export const recoverClusterNode = (node) => {
  return axios.post(`${API}/cluster/recover/${node}`);
};

export const sendClusterCommand = (command) => {
  return axios.post(`${API}/cluster/command`, {
    command,
  });
};

export const clearClusterData = () => {
  return axios.post(`${API}/cluster/clear`);
};

export const runClusterLoadTest = (count) => {
  return axios.post(`${API}/cluster/load-test`, {
    count,
  });
};