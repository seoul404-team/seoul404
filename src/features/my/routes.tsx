import { Navigate } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { screen } from "../../shared/navigation/screen";
import { Language } from "../onboarding";
import { My } from "./pages/My";
import { Nationality } from "./pages/Nationality";
import { Profile } from "./pages/Profile";

export const myRoutes = [
  screen("my", <My />),
  screen("passport", <Navigate to={paths.my} replace />),
  screen("profile", <Profile />),
  screen("emergency", <My emergency />),
  screen("nationality", <Nationality />),
  screen("language", <Language />),
];
