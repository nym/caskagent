import { NavLink, Route, Routes } from "react-router-dom";
import { Home } from "./pages/Home";
import { MePage } from "./pages/MePage";
import { WarehousePage } from "./pages/WarehousePage";
import { WarehousesPage } from "./pages/WarehousesPage";
import { AssetPage } from "./pages/AssetPage";
import { CollectionPage } from "./pages/CollectionPage";
import { PortfolioPage } from "./pages/PortfolioPage";

export function App() {
  return (
    <div>
      <nav className="top">
        <NavLink to="/" end>CaskAgent</NavLink>
        <NavLink to="/warehouses">Warehouses</NavLink>
        +
        <NavLink to="/portfolio">Portfolio</NavLink>
        <NavLink to="/collection">Collection</NavLink>
        <NavLink to="/me">My shelf</NavLink>
        
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/portfolio" element={<PortfolioPage />} />
        <Route path="/collection" element={<CollectionPage />} />
        <Route path="/me" element={<MePage />} />
        <Route path="/warehouses" element={<WarehousesPage />} />
        <Route path="/warehouses/:id" element={<WarehousePage />} />
        <Route path="/assets/:slug" element={<AssetPage />} />
      </Routes>
    </div>
  );
}
