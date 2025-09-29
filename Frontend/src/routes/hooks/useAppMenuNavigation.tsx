import React from "react";
import {MENU_ITEMS_MAP} from "../constants";
import doesHaveSelectedChild from "../utils/hasSelectedChild";
import useAccountContext from "src/hooks/useAccountContext";
import {UserRole} from "src/constants/auth";
import {UserRoleKey} from "src/types";
import {IAppMenuItem} from "src/routes/types";

const useAppMenuNavigation = () => {

    const {getUser} = useAccountContext();

    const user = getUser();

    let menuItems: IAppMenuItem[] = [];

    // Development mode - show all routes
    const isDevelopmentMode = true; // Set to false in production

    if (isDevelopmentMode) {
        // Show all routes for development/testing
        menuItems = MENU_ITEMS_MAP["AllRoutes"] ?? [];
    } else if (user) {
        const userRole = UserRole[user.roleId] as UserRoleKey;
        menuItems = MENU_ITEMS_MAP[userRole] ?? [];
        menuItems = [...MENU_ITEMS_MAP["Shared"]!, ...(MENU_ITEMS_MAP[userRole] ?? [])];
    } else {
        menuItems = MENU_ITEMS_MAP["Public"] ?? [];
    }

    return {
        appMenuItems: menuItems,
        doesHaveSelectedChild,
    };
};

export default useAppMenuNavigation;
