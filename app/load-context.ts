import { createContext } from 'react-router'

/** 정비 중이면 화면이 정비 안내로 바뀝니다. / Renders the maintenance stop instead of the consultation. */
export const maintenanceContext = createContext(false)
