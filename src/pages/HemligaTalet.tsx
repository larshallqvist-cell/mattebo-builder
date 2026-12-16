import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { backHomePath } from "@/lib/lastGrade";
import Talspel from "@/features/talspel/Talspel";

/**
 * Matematiklaboratoriet – Det hemliga talet. The activity itself is the delivered
 * module in src/features/talspel; this page only adds the way back and passes the
 * real teacher role (not the per-device Elevvy preview). The server decides who may
 * create and steer a room.
 */
const HemligaTalet = () => {
  const { isTeacher } = useAuth();
  return (
    <div className="min-h-screen" style={{ background: "#07263c" }}>
      <div className="px-3 pt-3 sm:px-6">
        <Link
          to={isTeacher ? "/admin" : backHomePath()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {isTeacher ? "Till lärarpanelen" : "Tillbaka"}
        </Link>
      </div>
      <Talspel teacher={isTeacher} />
    </div>
  );
};

export default HemligaTalet;
