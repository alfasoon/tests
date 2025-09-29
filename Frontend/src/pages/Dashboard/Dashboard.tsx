import React, { FC, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  CircularProgress,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Tabs,
  Tab,
  CardHeader,
  Divider,
} from "@mui/material";
import {
  Add,
  Search,
  Edit,
  Delete,
  Refresh,
  People,
  School,
  Upload,
  PersonAdd,
} from "@mui/icons-material";

const API_BASE_URL = "http://localhost:5000/api/v1";

interface User {
  id: number;
  username: string;
  email: string;
  name: string;
  roleId: number;
}

interface UserFormData {
  username: string;
  email: string;
  password: string;
  name: string;
  roleId: number;
}

interface FacultyFormData {
  name: string;
  email: string;
}

const Dashboard: FC = () => {
  // Tab state
  const [activeTab, setActiveTab] = useState(0);
  
  // Users state
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Filter states
  const [roleFilter, setRoleFilter] = useState<number | "all">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateRangeFilter, setDateRangeFilter] = useState<{start: string, end: string}>({start: "", end: ""});
  
  // Faculty state
  const [faculty, setFaculty] = useState<User[]>([]);
  const [facultyLoading, setFacultyLoading] = useState(false);
  const [facultySearchTerm, setFacultySearchTerm] = useState("");
  const [facultyPage, setFacultyPage] = useState(0);
  const [facultyRowsPerPage, setFacultyRowsPerPage] = useState(10);
  
  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  
  // Dialog states
  const [openDialog, setOpenDialog] = useState(false);
  const [openFacultyDialog, setOpenFacultyDialog] = useState(false);
  const [openUploadDialog, setOpenUploadDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    username: "",
    email: "",
    password: "",
    name: "",
    roleId: 2, // Default to University Training Officer instead of Super Admin
  });
  const [facultyFormData, setFacultyFormData] = useState<FacultyFormData>({
    name: "",
    email: "",
  });
  
  // Email validation states
  const [emailError, setEmailError] = useState<string>("");
  const [facultyEmailError, setFacultyEmailError] = useState<string>("");
  
  // Delete confirmation dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  
  // Email validation function
  const validateEmail = (email: string): string => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) return "Email is required";
    if (!emailRegex.test(email)) return "Please enter a valid email address";
    return "";
  };

  // Handle email change with validation
  const handleEmailChange = (email: string) => {
    setFormData({ ...formData, email });
    setEmailError(validateEmail(email));
  };

  const handleFacultyEmailChange = (email: string) => {
    setFacultyFormData({ ...facultyFormData, email });
    setFacultyEmailError(validateEmail(email));
  };
  
  // Snackbar states
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error" | "warning" | "info",
  });

  // Fetch users
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/user/users`);
      if (response.ok) {
        const data = await response.json();
        setUsers(data.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
    }
    setLoading(false);
  };

  // Fetch roles
  const fetchRoles = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/role/roles`);
      if (response.ok) {
        const data = await response.json();
        setRoles(data.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch roles:", error);
    }
  };

  // Fetch faculty (users with role 2 - University Training Officer)
  const fetchFaculty = async () => {
    setFacultyLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/user/users`);
      if (response.ok) {
        const data = await response.json();
        // Filter users with roleId 2 (University Training Officer)
        const facultyUsers = (data.data || []).filter((user: User) => user.roleId === 2);
        setFaculty(facultyUsers);
      }
    } catch (error) {
      console.error("Failed to fetch faculty:", error);
    }
    setFacultyLoading(false);
  };

  // Load data on component mount
  React.useEffect(() => {
    fetchUsers();
    fetchRoles();
    fetchFaculty();
  }, []);

  // Filter users based on search term and filters
  const filteredUsers = users.filter(user => {
    // Search filter
    const matchesSearch = (user.username || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.name || "").toLowerCase().includes(searchTerm.toLowerCase());
    
    // Role filter
    const matchesRole = roleFilter === "all" || user.roleId === roleFilter;
    
    // Status filter (active users have valid emails without .inactive)
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "active" && user.email && user.email.includes("@") && !user.email.includes(".inactive@")) ||
      (statusFilter === "inactive" && (!user.email || !user.email.includes("@") || user.email.includes(".inactive@")));
    
    // Date range filter (using user ID as proxy for creation date)
    const matchesDateRange = !dateRangeFilter.start || !dateRangeFilter.end || 
      (user.id >= parseInt(dateRangeFilter.start) && user.id <= parseInt(dateRangeFilter.end));
    
    return matchesSearch && matchesRole && matchesStatus && matchesDateRange;
  });

  // Filter faculty based on search term
  const filteredFaculty = faculty.filter(user =>
    (user.username || "").toLowerCase().includes(facultySearchTerm.toLowerCase()) ||
    (user.email || "").toLowerCase().includes(facultySearchTerm.toLowerCase()) ||
    (user.name || "").toLowerCase().includes(facultySearchTerm.toLowerCase())
  );

  // Pagination
  const paginatedUsers = filteredUsers.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const paginatedFaculty = filteredFaculty.slice(
    facultyPage * facultyRowsPerPage,
    facultyPage * facultyRowsPerPage + facultyRowsPerPage
  );

  // Handlers
  const handleOpenDialog = (user?: User) => {
    if (user) {
      // Prevent editing super admin
      if (isSuperAdmin(user.roleId)) {
        setSnackbar({
          open: true,
          message: "Super admin cannot be edited",
          severity: "error",
        });
        return;
      }
      
      setEditingUser(user);
      setFormData({
        username: user.username,
        email: user.email,
        password: "",
        name: user.name,
        roleId: user.roleId,
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: "",
        email: "",
        password: "",
        name: "",
        roleId: 2, // Default to University Training Officer instead of Super Admin
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingUser(null);
    setFormData({
      username: "",
      email: "",
      password: "",
      name: "",
      roleId: 2, // Default to University Training Officer instead of Super Admin
    });
    setEmailError("");
  };

  const handleSubmit = async () => {
    try {
      // Validate email before submission
      const emailValidationError = validateEmail(formData.email);
      if (emailValidationError) {
        setEmailError(emailValidationError);
        setSnackbar({
          open: true,
          message: "Please fix the email validation error",
          severity: "error",
        });
        return;
      }

      if (editingUser) {
        // Update user
        const response = await fetch(`${API_BASE_URL}/user/${editingUser.username}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            roleId: formData.roleId,
          }),
        });

        if (response.ok) {
          setSnackbar({
            open: true,
            message: "User updated successfully!",
            severity: "success",
          });
          fetchUsers(); // Refresh the list
          handleCloseDialog();
        } else {
          const errorData = await response.json();
          setSnackbar({
            open: true,
            message: errorData.message || "Failed to update user",
            severity: "error",
          });
        }
      } else {
        // Create new user
        const response = await fetch(`${API_BASE_URL}/user/user`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            roleId: formData.roleId,
          }),
        });

        if (response.ok) {
          setSnackbar({
            open: true,
            message: "User created successfully!",
            severity: "success",
          });
          fetchUsers(); // Refresh the list
          handleCloseDialog();
        } else {
          setSnackbar({
            open: true,
            message: "Failed to create user",
            severity: "error",
          });
        }
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "An error occurred",
        severity: "error",
      });
    }
  };

  const handleDeleteClick = (user: User) => {
    // Prevent deletion of super admin
    if (isSuperAdmin(user.roleId)) {
      setSnackbar({
        open: true,
        message: "Super admin cannot be deleted",
        severity: "error",
      });
      return;
    }

    setUserToDelete(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;

    try {
      const response = await fetch(`${API_BASE_URL}/user/${userToDelete.username}`, {
        method: "DELETE",
      });

      if (response.ok) {
        // Determine if this is a faculty member (roleId 2) for appropriate message
        const isFaculty = userToDelete.roleId === 2;
        setSnackbar({
          open: true,
          message: isFaculty ? "Faculty deleted successfully!" : "User deleted successfully!",
          severity: "success",
        });
        fetchUsers(); // Refresh the user list
        fetchFaculty(); // Refresh the faculty list
      } else {
        setSnackbar({
          open: true,
          message: "Failed to delete user",
          severity: "error",
        });
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "An error occurred",
        severity: "error",
      });
    } finally {
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setUserToDelete(null);
  };

  const handleStatusToggle = async (user: User) => {
    try {
      // Toggle status by updating email
      const newEmail = user.email && user.email.includes("@") 
        ? user.email.replace("@", ".inactive@") 
        : user.email && user.email.includes(".inactive@") 
          ? user.email.replace(".inactive@", "@")
          : user.email + "@activated.com";
      
      const response = await fetch(`${API_BASE_URL}/user/${user.username}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: user.name,
          email: newEmail,
          roleId: user.roleId,
        }),
      });

      if (response.ok) {
        setSnackbar({
          open: true,
          message: `User status updated to ${newEmail.includes("@") && !newEmail.includes(".inactive@") ? "Active" : "Inactive"}`,
          severity: "success",
        });
        fetchUsers(); // Refresh the list
        fetchFaculty(); // Refresh faculty list
      } else {
        setSnackbar({
          open: true,
          message: "Failed to update user status",
          severity: "error",
        });
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "Error updating user status",
        severity: "error",
      });
    }
  };

  // Faculty handlers
  const handleOpenFacultyDialog = (user?: User) => {
    if (user) {
      setFacultyFormData({
        name: user.name,
        email: user.email,
      });
    } else {
      setFacultyFormData({
        name: "",
        email: "",
      });
    }
    setOpenFacultyDialog(true);
  };

  const handleCloseFacultyDialog = () => {
    setOpenFacultyDialog(false);
    setFacultyFormData({
      name: "",
      email: "",
    });
    setFacultyEmailError("");
  };

  const handleFacultySubmit = async () => {
    try {
      // Validate email before submission
      const emailValidationError = validateEmail(facultyFormData.email);
      if (emailValidationError) {
        setFacultyEmailError(emailValidationError);
        setSnackbar({
          open: true,
          message: "Please fix the email validation error",
          severity: "error",
        });
        return;
      }

      const response = await fetch(`${API_BASE_URL}/user/user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: facultyFormData.name,
          email: facultyFormData.email,
        }),
      });

      if (response.ok) {
        setSnackbar({
          open: true,
          message: "Faculty member created successfully!",
          severity: "success",
        });
        fetchUsers(); // Refresh the list
        fetchFaculty(); // Refresh faculty list
        handleCloseFacultyDialog();
      } else {
        setSnackbar({
          open: true,
          message: "Failed to create faculty member",
          severity: "error",
        });
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "An error occurred",
        severity: "error",
      });
    }
  };

  // File upload handlers
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      setSnackbar({
        open: true,
        message: "Please select a file to upload",
        severity: "warning",
      });
      return;
    }

    setUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch(`${API_BASE_URL}/upload-students`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        setSnackbar({
          open: true,
          message: "Students uploaded successfully!",
          severity: "success",
        });
        fetchUsers(); // Refresh the list
        setSelectedFile(null);
        setOpenUploadDialog(false);
      } else {
        setSnackbar({
          open: true,
          message: "Failed to upload students",
          severity: "error",
        });
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "An error occurred during upload",
        severity: "error",
      });
    }
    setUploadLoading(false);
  };

  const getRoleName = (roleId: number) => {
    const role = roles.find(r => r.id === roleId);
    if (!role) return "Unknown";
    
    // Proper capitalization mapping
    const roleCapitalization: { [key: string]: string } = {
      "super admin": "Super Admin",
      "university training officer": "University Training Officer",
      "trainer": "Trainer",
      "student": "Student",
      "administration and registration": "Administration and Registration",
      "company": "Company"
    };
    
    return roleCapitalization[role.role.toLowerCase()] || role.role;
  };

  const isSuperAdmin = (roleId: number) => {
    return roleId === 1; // Super admin has roleId 1
  };

  return (
    <Box sx={{ p: 4, maxWidth: '100%', width: '100%' }}>
      <Typography variant="h4" gutterBottom>
        User Management Dashboard
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
        Manage system users, faculty, and bulk operations
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={4} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4} lg={3}>
          <Card sx={{ minHeight: 120 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h3" component="div" sx={{ mb: 1 }}>
                {users.length}
              </Typography>
              <Typography variant="h6" color="text.secondary">Total Users</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={3}>
          <Card sx={{ minHeight: 120 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h3" component="div" sx={{ mb: 1 }}>
                {faculty.length}
              </Typography>
              <Typography variant="h6" color="text.secondary">Faculty Members</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={3}>
          <Card sx={{ minHeight: 120 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h3" component="div" sx={{ mb: 1 }}>
                5
              </Typography>
              <Typography variant="h6" color="text.secondary">Available Roles</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, newValue) => setActiveTab(newValue)}
          aria-label="management tabs"
          sx={{ px: 2 }}
        >
          <Tab 
            icon={<People />} 
            label="All Users" 
            iconPosition="start"
            sx={{ minHeight: 60, py: 1 }}
          />
          <Tab 
            icon={<School />} 
            label="Faculty Management" 
            iconPosition="start"
            sx={{ minHeight: 60, py: 1 }}
          />
          <Tab 
            icon={<Upload />} 
            label="Bulk Operations" 
            iconPosition="start"
            sx={{ minHeight: 60, py: 1 }}
          />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      {activeTab === 0 && (
        <>
          {/* All Users Tab */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(0); // Reset to first page when searching
                  }}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: "text.secondary" }} />,
                  }}
                  sx={{ '& .MuiInputBase-root': { height: 48 } }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth sx={{ '& .MuiInputBase-root': { height: 48 } }}>
                  <Select
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value === "all" ? "all" : Number(e.target.value));
                      setPage(0); // Reset to first page when filtering
                    }}
                    displayEmpty
                  >
                    <MenuItem value="all">All Roles</MenuItem>
                    {roles.map((role) => (
                      <MenuItem key={role.id} value={role.id}>
                        {role.role === "super admin" ? "Super Admin" :
                         role.role === "university training officer" ? "University Training Officer" :
                         role.role === "administration and registration" ? "Administration and Registration" :
                         role.role.charAt(0).toUpperCase() + role.role.slice(1)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth sx={{ '& .MuiInputBase-root': { height: 48 } }}>
                  <Select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(0); // Reset to first page when filtering
                    }}
                    displayEmpty
                  >
                    <MenuItem value="all">All Status</MenuItem>
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <Button
                  variant="outlined"
                  startIcon={<Refresh />}
                  onClick={fetchUsers}
                  fullWidth
                  sx={{ height: 48 }}
                >
                  Refresh
                </Button>
              </Grid>
            </Grid>
            
            {/* Date Range Filter */}
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Start ID"
                  type="number"
                  value={dateRangeFilter.start}
                  onChange={(e) => {
                    setDateRangeFilter({...dateRangeFilter, start: e.target.value});
                    setPage(0); // Reset to first page when filtering
                  }}
                  placeholder="Min User ID"
                  sx={{ '& .MuiInputBase-root': { height: 48 } }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="End ID"
                  type="number"
                  value={dateRangeFilter.end}
                  onChange={(e) => {
                    setDateRangeFilter({...dateRangeFilter, end: e.target.value});
                    setPage(0); // Reset to first page when filtering
                  }}
                  placeholder="Max User ID"
                  sx={{ '& .MuiInputBase-root': { height: 48 } }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setSearchTerm("");
                    setRoleFilter("all");
                    setStatusFilter("all");
                    setDateRangeFilter({start: "", end: ""});
                    setPage(0);
                  }}
                  fullWidth
                  sx={{ height: 48 }}
                >
                  Clear Filters
                </Button>
              </Grid>
              <Grid item xs={12} md={3}>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => handleOpenDialog()}
                  fullWidth
                  sx={{ height: 48 }}
                >
                  Add User
                </Button>
              </Grid>
            </Grid>
            
            {/* Active Filters Summary */}
            {(searchTerm || roleFilter !== "all" || statusFilter !== "all" || dateRangeFilter.start || dateRangeFilter.end) && (
              <Box sx={{ mt: 2, p: 2, bgcolor: "grey.100", borderRadius: 1 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: "bold" }}>
                  Active Filters:
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {searchTerm && (
                    <Chip
                      label={`Search: "${searchTerm}"`}
                      onDelete={() => {
                        setSearchTerm("");
                        setPage(0);
                      }}
                      size="small"
                      color="primary"
                    />
                  )}
                  {roleFilter !== "all" && (
                    <Chip
                      label={`Role: ${roles.find(r => r.id === roleFilter)?.role || "Unknown"}`}
                      onDelete={() => {
                        setRoleFilter("all");
                        setPage(0);
                      }}
                      size="small"
                      color="secondary"
                    />
                  )}
                  {statusFilter !== "all" && (
                    <Chip
                      label={`Status: ${statusFilter}`}
                      onDelete={() => {
                        setStatusFilter("all");
                        setPage(0);
                      }}
                      size="small"
                      color="info"
                    />
                  )}
                  {(dateRangeFilter.start || dateRangeFilter.end) && (
                    <Chip
                      label={`ID Range: ${dateRangeFilter.start || "min"} - ${dateRangeFilter.end || "max"}`}
                      onDelete={() => {
                        setDateRangeFilter({start: "", end: ""});
                        setPage(0);
                      }}
                      size="small"
                      color="warning"
                    />
                  )}
                </Box>
              </Box>
            )}
          </Paper>

          {/* Users Table */}
          <Paper sx={{ width: "100%", overflow: 'auto' }}>
            <TableContainer sx={{ minWidth: 800 }}>
              <Table sx={{ minWidth: 800 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem' }}>ID</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 150 }}>Username</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 200 }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 150 }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 150 }}>Role</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 120 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 120 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : paginatedUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        <Typography variant="body2" color="text.secondary">
                          {searchTerm ? "No users found matching your search" : "No users found. Click 'Add User' to create your first user."}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedUsers.map((user) => (
                      <TableRow key={user.id} sx={{ '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' } }}>
                        <TableCell sx={{ py: 2 }}>{user.id}</TableCell>
                        <TableCell sx={{ py: 2, fontWeight: 'medium' }}>{user.username}</TableCell>
                        <TableCell sx={{ py: 2 }}>{user.email}</TableCell>
                        <TableCell sx={{ py: 2 }}>{user.name}</TableCell>
                        <TableCell sx={{ py: 2 }}>
                          <Chip
                            label={getRoleName(user.roleId)}
                            color="primary"
                            variant="outlined"
                            size="medium"
                          />
                        </TableCell>
                        <TableCell sx={{ py: 2 }}>
                          <Chip
                            label={user.email && user.email.includes("@") && !user.email.includes(".inactive@") ? "Active" : "Inactive"}
                            color={user.email && user.email.includes("@") && !user.email.includes(".inactive@") ? "success" : "error"}
                            variant="outlined"
                            size="medium"
                            onClick={() => handleStatusToggle(user)}
                            sx={{ cursor: "pointer" }}
                            title="Click to toggle status"
                          />
                        </TableCell>
                        <TableCell sx={{ py: 2 }}>
                          <IconButton
                            size="medium"
                            onClick={() => handleOpenDialog(user)}
                            sx={{ mr: 1 }}
                            disabled={isSuperAdmin(user.roleId)}
                            title={isSuperAdmin(user.roleId) ? "Super admin cannot be edited" : "Edit user"}
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            size="medium"
                            onClick={() => handleDeleteClick(user)}
                            color="error"
                            disabled={isSuperAdmin(user.roleId)}
                            title={isSuperAdmin(user.roleId) ? "Super admin cannot be deleted" : "Delete user"}
                          >
                            <Delete />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={filteredUsers.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              onRowsPerPageChange={(event) => {
                setRowsPerPage(parseInt(event.target.value, 10));
                setPage(0);
              }}
            />
          </Paper>
        </>
      )}

      {activeTab === 1 && (
        <>
          {/* Faculty Management Tab */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  placeholder="Search faculty..."
                  value={facultySearchTerm}
                  onChange={(e) => setFacultySearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: "text.secondary" }} />,
                  }}
                  sx={{ '& .MuiInputBase-root': { height: 48 } }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <Button
                  variant="outlined"
                  startIcon={<Refresh />}
                  onClick={fetchFaculty}
                  fullWidth
                  sx={{ height: 48 }}
                >
                  Refresh
                </Button>
              </Grid>
              <Grid item xs={12} md={2}>
                <Button
                  variant="contained"
                  startIcon={<PersonAdd />}
                  onClick={() => handleOpenFacultyDialog()}
                  fullWidth
                  sx={{ height: 48 }}
                >
                  Add Faculty
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Faculty Table */}
          <Paper sx={{ width: "100%", overflow: 'auto' }}>
            <TableContainer sx={{ minWidth: 800 }}>
              <Table sx={{ minWidth: 800 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem' }}>ID</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 150 }}>Username</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 200 }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 150 }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: '1rem', minWidth: 120 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {facultyLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : paginatedFaculty.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <Typography variant="body2" color="text.secondary">
                          {facultySearchTerm ? "No faculty found matching your search" : "No faculty found. Click 'Add Faculty' to create your first faculty member."}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedFaculty.map((user) => (
                      <TableRow key={user.id} sx={{ '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' } }}>
                        <TableCell sx={{ py: 2 }}>{user.id}</TableCell>
                        <TableCell sx={{ py: 2, fontWeight: 'medium' }}>{user.username}</TableCell>
                        <TableCell sx={{ py: 2 }}>{user.email}</TableCell>
                        <TableCell sx={{ py: 2 }}>{user.name}</TableCell>
                        <TableCell sx={{ py: 2 }}>
                          <IconButton
                            size="medium"
                            onClick={() => handleOpenFacultyDialog(user)}
                            sx={{ mr: 1 }}
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            size="medium"
                            onClick={() => handleDeleteClick(user)}
                            color="error"
                            disabled={isSuperAdmin(user.roleId)}
                            title={isSuperAdmin(user.roleId) ? "Super admin cannot be deleted" : "Delete user"}
                          >
                            <Delete />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={filteredFaculty.length}
              rowsPerPage={facultyRowsPerPage}
              page={facultyPage}
              onPageChange={(_, newPage) => setFacultyPage(newPage)}
              onRowsPerPageChange={(event) => {
                setFacultyRowsPerPage(parseInt(event.target.value, 10));
                setFacultyPage(0);
              }}
            />
          </Paper>
        </>
      )}

      {activeTab === 2 && (
        <>
          {/* Bulk Operations Tab */}
          <Grid container spacing={4}>
            <Grid item xs={12} md={6} lg={4}>
              <Card sx={{ height: '100%' }}>
                <CardHeader title="Upload Students" />
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Upload an Excel file to bulk import students into the system.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Upload />}
                    onClick={() => setOpenUploadDialog(true)}
                    fullWidth
                    sx={{ height: 48 }}
                  >
                    Upload Students File
                  </Button>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6} lg={4}>
              <Card sx={{ height: '100%' }}>
                <CardHeader title="System Operations" />
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Perform bulk operations on users and data.
                  </Typography>
                  <Button
                    variant="outlined"
                    startIcon={<Refresh />}
                    onClick={() => {
                      fetchUsers();
                      fetchFaculty();
                    }}
                    fullWidth
                    sx={{ height: 48 }}
                  >
                    Refresh All Data
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}

      {/* User Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ pb: 2 }}>
          <Typography variant="h5">
            {editingUser ? "Edit User" : "Add New User"}
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Full Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                sx={{ '& .MuiInputBase-root': { height: 48 } }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => handleEmailChange(e.target.value)}
                required
                error={!!emailError}
                helperText={emailError}
                sx={{ '& .MuiInputBase-root': { height: 48 } }}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth required sx={{ '& .MuiInputBase-root': { height: 48 } }}>
                <InputLabel>Role</InputLabel>
                <Select
                  value={formData.roleId}
                  onChange={(e) => setFormData({ ...formData, roleId: e.target.value as number })}
                  label="Role"
                >
                  {roles.filter(role => role.id !== 1).map((role) => {
                    // Proper capitalization mapping
                    const roleCapitalization: { [key: string]: string } = {
                      "super admin": "Super Admin",
                      "university training officer": "University Training Officer",
                      "trainer": "Trainer",
                      "student": "Student",
                      "administration and registration": "Administration and Registration",
                      "company": "Company"
                    };
                    
                    const displayName = roleCapitalization[role.role.toLowerCase()] || role.role;
                    
                    return (
                      <MenuItem key={role.id} value={role.id}>
                        {displayName}
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleCloseDialog} size="large">Cancel</Button>
          <Button onClick={handleSubmit} variant="contained" size="large">
            {editingUser ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Faculty Dialog */}
      <Dialog open={openFacultyDialog} onClose={handleCloseFacultyDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ pb: 2 }}>
          <Typography variant="h5">Add New Faculty Member</Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Faculty Name"
                value={facultyFormData.name}
                onChange={(e) => setFacultyFormData({ ...facultyFormData, name: e.target.value })}
                required
                sx={{ '& .MuiInputBase-root': { height: 48 } }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Faculty Email"
                type="email"
                value={facultyFormData.email}
                onChange={(e) => handleFacultyEmailChange(e.target.value)}
                required
                error={!!facultyEmailError}
                helperText={facultyEmailError}
                sx={{ '& .MuiInputBase-root': { height: 48 } }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleCloseFacultyDialog} size="large">Cancel</Button>
          <Button onClick={handleFacultySubmit} variant="contained" size="large">
            Create Faculty
          </Button>
        </DialogActions>
      </Dialog>

      {/* Upload Dialog */}
      <Dialog open={openUploadDialog} onClose={() => setOpenUploadDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ pb: 2 }}>
          <Typography variant="h5">Upload Students File</Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Select an Excel file (.xlsx) containing student data to bulk import.
              </Typography>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                style={{ 
                  width: "100%", 
                  padding: "12px",
                  border: "2px dashed #ccc",
                  borderRadius: "8px",
                  fontSize: "16px"
                }}
              />
              {selectedFile && (
                <Typography variant="body2" color="primary" sx={{ mt: 2, display: "block", fontWeight: 'medium' }}>
                  ✅ Selected: {selectedFile.name}
                </Typography>
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={() => setOpenUploadDialog(false)} size="large">Cancel</Button>
          <Button
            onClick={handleUploadSubmit}
            variant="contained"
            disabled={!selectedFile || uploadLoading}
            size="large"
          >
            {uploadLoading && <CircularProgress size={20} sx={{ mr: 1 }} />}
            Upload
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ pb: 2 }}>
          <Typography variant="h6">Confirm Deletion</Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <Typography>
            Are you sure you want to delete user <strong>{userToDelete?.name}</strong> ({userToDelete?.username})?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleDeleteCancel} size="large">
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteConfirm} 
            variant="contained" 
            color="error" 
            size="large"
          >
            Delete User
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Dashboard;
