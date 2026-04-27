import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Location {
    latitude: number;
    longitude: number;
    address?: string;
}

interface WeatherState {
    origin: Location | null;
    tempUnit: 'celsius' | 'fahrenheit';
    newsCategories: {
        [key: string]: boolean;
    };
}

const initialState: WeatherState = {
    origin: null,
    tempUnit: 'celsius',
    newsCategories: {
        general: true,
        technology: true,
        science: true,
        business: false,
        health: false,
        sports: false,
        entertainment: false,
    },
};

const weatherSlice = createSlice({
    name: 'weather',
    initialState,
    reducers: {
        setOrigin: (state, action: PayloadAction<Location>) => {
            state.origin = action.payload;
        },
        setTempUnit: (state, action: PayloadAction<'celsius' | 'fahrenheit'>) => {
            state.tempUnit = action.payload;
        },
        setNewsCategories: (state, action: PayloadAction<{ [key: string]: boolean }>) => {
            state.newsCategories = action.payload;
        },
    },
});

export const { setOrigin, setTempUnit, setNewsCategories } = weatherSlice.actions;
export default weatherSlice.reducer;