export default function Tree({ position, color = '#66bb6a' }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.6]} />
        <meshStandardMaterial color="#8d6e63" />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow>
        <coneGeometry args={[0.4, 0.9, 6]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  )
}
