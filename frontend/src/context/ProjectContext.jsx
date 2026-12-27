import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./AuthContext";
import {
    createProject,
    getProjects,
    getProject,
    updateProject as updateProjectApi,
    deleteProject as deleteProjectApi,
} from "../api/project";

const ProjectContext = createContext();

export function ProjectProvider({ children }) {
    const { isAuthenticated } = useContext(AuthContext);
    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState(null);
    const [loading, setLoading] = useState(false);

    const loadProjects = useCallback(async () => {
        try {
            setLoading(true);
            const response = await getProjects();
            setProjects(response.projects || response);
        } catch (error) {
            console.error("Load Projects Error:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    const addProject = useCallback(async (payload) => {
        const response = await createProject(payload);
        await loadProjects();
        return response;
    }, [loadProjects]);

    const editProject = useCallback(async (projectId, payload) => {
        const response = await updateProjectApi(projectId, payload);
        await loadProjects();
        return response;
    }, [loadProjects]);

    const removeProject = useCallback(async (projectId) => {
        const response = await deleteProjectApi(projectId);
        await loadProjects();
        return response;
    }, [loadProjects]);

    const getProjectById = useCallback(async (projectId) => {
        const response = await getProject(projectId);
        return response.project || response;
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            setProjects([]);
            return;
        }
        loadProjects();
    }, [isAuthenticated, loadProjects]);

    const value = useMemo(() => ({
        projects,
        loading,
        selectedProject,
        setSelectedProject,
        loadProjects,
        addProject,
        editProject,
        removeProject,
        getProjectById,
    }), [projects, loading, selectedProject, loadProjects, addProject, editProject, removeProject, getProjectById]);

    return (
        <ProjectContext.Provider value={value}>
            {children}
        </ProjectContext.Provider>
    );
}

export function useProject() {
    const context = useContext(ProjectContext);
    if (!context) {
        throw new Error("useProject must be used inside ProjectProvider");
    }
    return context;
}
