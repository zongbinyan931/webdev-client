import Connection from "./Connection";
import Todos from "./Todos";
import Users from "./Users";
import "./lab6.css";
export default function Lab6() {
  return <div id="wd-lab6">
    <h2>Lab 6 — MongoDB</h2>
    <p>Connect to MongoDB and use Mongoose to create, query, update, and delete documents.</p>
    <Connection />
    <Todos />
    <Users />
  </div>;
}
