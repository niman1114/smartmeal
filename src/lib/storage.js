const STORAGE_KEY = 'smartmeal_data_v1';

const DEFAULT_DATA = {
  user_settings: {
    recent_dishes: [],
    ng_ingredients: [],
    max_time: '30',
    api_key: '', // For Real AI mode
  },
  history: {
    disliked: [],
    liked: [],
    last_plan: null,
  }
};

export const getStorageData = () => {
  if (typeof window === 'undefined') return DEFAULT_DATA;
  
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : DEFAULT_DATA;
  } catch (e) {
    console.error('Failed to load data', e);
    return DEFAULT_DATA;
  }
};

export const saveStorageData = (data) => {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save data', e);
  }
};

export const updateUserSettings = (settings) => {
  const current = getStorageData();
  const newData = {
    ...current,
    user_settings: {
      ...current.user_settings,
      ...settings
    }
  };
  saveStorageData(newData);
  return newData;
};
