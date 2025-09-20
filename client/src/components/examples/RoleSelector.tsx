import RoleSelector, { UserRole } from '../RoleSelector'

export default function RoleSelectorExample() {
  const handleRoleSelect = (role: UserRole) => {
    console.log('Role selected:', role);
  };

  return (
    <div className="min-h-screen bg-background">
      <RoleSelector onRoleSelect={handleRoleSelect} />
    </div>
  )
}