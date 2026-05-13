

function checkPermission(permissionName) {
    return (req, res, next) => {

        if (req.user.role === "owner") {
            return next(); // Owner has full access
        }

        if (!req.user.permissions.includes(permissionName)) {
            return res.status(200).json({
                success: false,
                message: "Access denied"
            });
        }

        next();
    };
}

export default checkPermission