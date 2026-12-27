--!strict
-- Impose une vitesse à un personnage pendant un court instant.
-- À appeler du côté qui contrôle sa physique : le client pour un joueur, le serveur pour un bot.
return function(racine: BasePart, vitesse: Vector3, duree: number)
	local ancienne = racine:FindFirstChild("Impulsion")
	if ancienne then
		ancienne:Destroy()
	end
	local attache = Instance.new("Attachment")
	attache.Name = "Impulsion"
	attache.Parent = racine
	local force = Instance.new("LinearVelocity")
	force.Attachment0 = attache
	force.RelativeTo = Enum.ActuatorRelativeTo.World
	force.MaxForce = math.huge
	force.VectorVelocity = vitesse
	force.Parent = attache
	task.delay(duree, function()
		attache:Destroy()
	end)
end
