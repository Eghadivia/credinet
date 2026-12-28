import { createAxiosInstance } from "../createAxiosInstance";
import { getApiBaseUrl } from "../get-api-url";

const authApi = createAxiosInstance(getApiBaseUrl());

export default authApi;
