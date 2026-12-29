import { createContext, useContext } from 'react'
import { routeFor, type Route } from './content'

export const RouteContext = createContext<Route>(routeFor(''))
/** The page being shown: the homepage, one of the extra pages, or nothing (not found). */
export const useRoute = () => useContext(RouteContext)
