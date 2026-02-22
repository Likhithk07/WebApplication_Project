import { useState, useEffect } from 'react';
import api from '../services/api';

function RecipeManager() {
    const [menuItems, setMenuItems] = useState([]);
    const [selectedMenuItem, setSelectedMenuItem] = useState(null);
    const [ingredients, setIngredients] = useState([]);
    const [recipe, setRecipe] = useState([]);
    const [loading, setLoading] = useState(true);

    // Form state
    const [selectedIngredient, setSelectedIngredient] = useState('');
    const [quantityNeeded, setQuantityNeeded] = useState(1);

    // Create Menu Item State
    const [newDish, setNewDish] = useState({ name: '', category: 'Main Course', price: '' });
    const [creating, setCreating] = useState(false);

    // Recipe Overview State
    const [recipeOverview, setRecipeOverview] = useState([]);

    const fetchData = async () => {
        setLoading(true);
        // define base loaders
        const loadMenu = api.get('/menu').then(res => setMenuItems(res.data)).catch(e => console.error("Menu load failed", e));
        const loadInventory = api.get('/inventory').then(res => setIngredients(res.data)).catch(e => console.error("Inventory load failed", e));

        // Load recipes safely
        const loadRecipes = api.get('/recipes')
            .then(res => setRecipeOverview(res.data))
            .catch(e => {
                console.error("Recipe Overview load failed", e);
                setRecipeOverview([]); // Ensure it's empty array on fail
            });

        try {
            await Promise.all([loadMenu, loadInventory, loadRecipes]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCreateDish = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/menu', newDish);
            await fetchData(); // This now updates overview too
            setNewDish({ name: '', category: 'Main Course', price: '' });
            setSelectedMenuItem(res.data.id);
            setCreating(false);
            alert('Dish created successfully!');
        } catch (err) {
            console.error('Failed to create dish');
            alert('Failed to create dish');
        }
    };

    const handleDeleteDish = async () => {
        if (!selectedMenuItem) return;
        if (!window.confirm('Delete this dish and all its recipes?')) return;

        try {
            await api.delete(`/menu/${selectedMenuItem}`);
            setSelectedMenuItem(null);
            setRecipe([]);
            await fetchData();
        } catch (err) {
            console.error('Failed to delete dish');
        }
    };

    // ... (rest of the file logic stays the same) ...
    const fetchRecipe = async (menuId) => {
        console.log(`Fetching recipe for menuId: ${menuId}`);
        try {
            const res = await api.get(`/recipes/menu/${menuId}/ingredients`);
            console.log('Recipe response:', res.data);
            setRecipe(res.data);
            if (res.data.length === 0) console.warn('Recipe is empty');
        } catch (err) {
            console.error('Failed to load recipe', err);
        }
    };

    const handleMenuItemChange = (e) => {
        const menuId = e.target.value;
        console.log(`Selected Menu Item ID: ${menuId}`);
        setSelectedMenuItem(menuId);
        if (menuId) {
            fetchRecipe(menuId);
        } else {
            console.log('No menu item selected, clearing recipe');
            setRecipe([]);
        }
    };

    const handleAddIngredient = async (e) => {
        e.preventDefault();
        if (!selectedMenuItem || !selectedIngredient) return;

        try {
            await api.post(`/recipes/menu/${selectedMenuItem}/ingredients`, {
                ingredient_id: selectedIngredient,
                quantity_needed: quantityNeeded
            });
            fetchRecipe(selectedMenuItem);
            setSelectedIngredient('');
            setQuantityNeeded(1);
        } catch (err) {
            console.error('Failed to add ingredient');
            alert('Failed to add ingredient. It might already exist in the recipe.');
        }
    };

    const handleRemoveIngredient = async (recipeId) => {
        if (!window.confirm('Remove this ingredient?')) return;
        try {
            await api.delete(`/recipes/menu/${selectedMenuItem}/ingredients/${recipeId}`);
            fetchRecipe(selectedMenuItem);
        } catch (err) {
            console.error('Failed to remove ingredient');
        }
    };

    if (loading) return <p>Loading...</p>;


    return (
        <div>
            <h2 className="title">Recipe Manager</h2>
            <p style={{ color: '#666', marginBottom: '20px' }}>Link ingredients to menu items to automate inventory tracking.</p>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <label style={{ fontWeight: 'bold' }}>Select Menu Item</label>
                    <button className="btn" onClick={() => setCreating(!creating)} style={{ fontSize: '0.9rem', padding: '5px 10px' }}>
                        {creating ? 'Cancel' : '➕ Create New Dish'}
                    </button>
                </div>

                {creating && (
                    <div style={{ padding: '15px', background: '#f8fafc', borderRadius: '8px', marginBottom: '15px', border: '1px solid #e2e8f0' }}>
                        <h4 style={{ margin: '0 0 10px 0' }}>New Dish Details</h4>
                        <form onSubmit={handleCreateDish} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '10px', alignItems: 'end' }}>
                            <div>
                                <label style={{ fontSize: '0.85rem' }}>Name</label>
                                <input className="input" value={newDish.name} onChange={e => setNewDish({ ...newDish, name: e.target.value })} required placeholder="Dish Name" />
                            </div>
                            <div>
                                <label style={{ fontSize: '0.85rem' }}>Category</label>
                                <select className="input" value={newDish.category} onChange={e => setNewDish({ ...newDish, category: e.target.value })}>
                                    <option>Main Course</option>
                                    <option>Appetizer</option>
                                    <option>Beverage</option>
                                    <option>Dessert</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ fontSize: '0.85rem' }}>Price</label>
                                <input className="input" type="number" step="0.01" value={newDish.price} onChange={e => setNewDish({ ...newDish, price: e.target.value })} required placeholder="0.00" />
                            </div>
                            <button type="submit" className="btn">Save Dish</button>
                        </form>
                    </div>
                )}

                <div style={{ display: 'flex', gap: '10px' }}>
                    <select
                        className="input"
                        onChange={handleMenuItemChange}
                        value={selectedMenuItem || ''}
                        style={{ flex: 1 }}
                    >
                        <option value="">-- Select a Dish --</option>
                        {menuItems.map(item => (
                            <option key={item.id} value={item.id}>{item.name} ({item.category})</option>
                        ))}
                    </select>
                    {selectedMenuItem && (
                        <button className="btn btn-danger" onClick={handleDeleteDish}>Delete Dish</button>
                    )}
                </div>
            </div>

            {selectedMenuItem && (
                <>
                    <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid var(--primary-color)' }}>
                        <h3>Add Ingredient to Recipe</h3>
                        <form onSubmit={handleAddIngredient} style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                            <div style={{ flex: 1 }}>
                                <label>Ingredient</label>
                                <select
                                    className="input"
                                    value={selectedIngredient}
                                    onChange={e => setSelectedIngredient(e.target.value)}
                                    required
                                >
                                    <option value="">-- Select Ingredient --</option>
                                    {ingredients.map(ing => (
                                        <option key={ing.id} value={ing.id}>{ing.name} (Stock: {ing.quantity} {ing.unit})</option>
                                    ))}
                                </select>
                            </div>
                            <div style={{ width: '150px' }}>
                                <label>Quantity Needed</label>
                                <input
                                    type="number"
                                    className="input"
                                    min="1"
                                    value={quantityNeeded}
                                    onChange={e => setQuantityNeeded(parseInt(e.target.value))}
                                    required
                                />
                            </div>
                            <button type="submit" className="btn">Add Link</button>
                        </form>
                    </div>

                    <div>
                        <h3>Current Recipe</h3>
                        {recipe.length === 0 ? (
                            <p>No ingredients linked to this dish yet.</p>
                        ) : (
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Ingredient</th>
                                        <th>Quantity Needed</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recipe.map(r => (
                                        <tr key={r.id}>
                                            <td>{r.name}</td>
                                            <td>{r.quantity_needed} {r.unit}</td>
                                            <td>
                                                <button className="btn btn-danger" onClick={() => handleRemoveIngredient(r.id)}>Remove</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </>
            )}
            {/* Recipe Overview Section */}
            <div className="card" style={{ marginTop: '3rem' }}>
                <h3>Recipe Overview</h3>
                <p style={{ color: '#666', marginBottom: '15px' }}>Summary of all dishes and their required ingredients.</p>

                <table className="table">
                    <thead>
                        <tr>
                            <th>Dish Name</th>
                            <th>Category</th>
                            <th>Ingredients</th>
                        </tr>
                    </thead>
                    <tbody>
                        {Array.isArray(recipeOverview) && Object.values(recipeOverview.reduce((acc, curr) => {
                            if (!acc[curr.menu_item_id]) {
                                acc[curr.menu_item_id] = {
                                    id: curr.menu_item_id,
                                    name: curr.menu_item_name,
                                    category: curr.category,
                                    ingredients: []
                                };
                            }
                            if (curr.ingredient_name) {
                                acc[curr.menu_item_id].ingredients.push(`${curr.ingredient_name} (${curr.quantity_needed} ${curr.unit})`);
                            }
                            return acc;
                        }, {})).map(dish => (
                            <tr key={dish.id}>
                                <td style={{ fontWeight: 'bold' }}>{dish.name}</td>
                                <td>{dish.category}</td>
                                <td>
                                    {dish.ingredients.length > 0 ? (
                                        dish.ingredients.join(', ')
                                    ) : (
                                        <span style={{ color: '#999', fontStyle: 'italic' }}>No ingredients linked</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default RecipeManager;
