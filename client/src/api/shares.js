import axios from "axios";
import api from "./axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const getContactShare = async (contactId) => {
  const { data } = await api.get(`/contacts/${contactId}/share`);
  return data;
};

export const createOrRegenerateShare = async (contactId, visibleFields) => {
  const { data } = await api.post(`/contacts/${contactId}/share`, { visibleFields });
  return data;
};

export const updateShareFields = async (contactId, visibleFields) => {
  const { data } = await api.patch(`/contacts/${contactId}/share`, { visibleFields });
  return data;
};

export const revokeShare = async (contactId) => {
  const { data } = await api.delete(`/contacts/${contactId}/share`);
  return data;
};

// Public endpoint: do not attach auth token
export const fetchPublicContact = async (token) => {
  const { data } = await axios.get(`${BASE_URL}/share/${encodeURIComponent(token)}`);
  return data;
};
