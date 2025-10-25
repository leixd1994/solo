import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout/Layout";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import RiskAssessment from "@/pages/RiskAssessment";
import Portfolio from "@/pages/Portfolio";
import MarketAnalysis from "@/pages/MarketAnalysis";

export default function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/risk-assessment" element={<RiskAssessment />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/market-analysis" element={<MarketAnalysis />} />
        </Routes>
      </Layout>
    </Router>
  );
}
