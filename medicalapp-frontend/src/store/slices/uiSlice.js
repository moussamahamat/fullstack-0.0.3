// store/slices/uiSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isSidebarVisible: false,
  isNavbarVisible: false,
  isNavbarUserVisible: false,
  isSubmenuVisible: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.isSidebarVisible = !state.isSidebarVisible;
    },
    closeSidebar: (state) => {
      state.isSidebarVisible = false;
    },
    toggleNavbar: (state) => {
      state.isNavbarVisible = !state.isNavbarVisible;
    },
    toggleNavbarUser: (state) => {
      state.isNavbarUserVisible = !state.isNavbarUserVisible;
    },
    closeNavbarUser: (state) => {
      state.isNavbarUserVisible = false;
    },
    toggleSubmenu: (state) => {
      state.isSubmenuVisible = !state.isSubmenuVisible;
    },
    closeSubmenu: (state) => {
      state.isSubmenuVisible = false;
    },
  },
});

export const {
  toggleSidebar,
  closeSidebar,
  toggleNavbar,
  toggleNavbarUser,
  closeNavbarUser,
  toggleSubmenu,
  closeSubmenu,
} = uiSlice.actions;

export default uiSlice.reducer;
