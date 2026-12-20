import React from "react";
import { LockKeyhole } from "lucide-react";
export default function AssignedDesign({ design }) {
  return (
    <div className="assigned-design">
      <div className="row">
        <LockKeyhole size={19} />
        <b>Customer design</b>
        <span className="pill">Read only</span>
      </div>
      <p>
        <strong>{design || "MODERN"}</strong> · Managed by Super Admin
      </p>
    </div>
  );
}
