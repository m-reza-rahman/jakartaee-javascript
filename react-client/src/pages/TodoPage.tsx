import { FormEvent, useCallback, useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  List,
  ListItem,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { fetchToDos, createToDo, updateToDo, deleteToDo } from '../services/todoApi';

interface ToDoItem {
  id: number;
  description: string;
  completed?: boolean;
}

interface TodoPageProps {
  username: string;
}

const MIN_DESCRIPTION_LENGTH = 5;
const MAX_DESCRIPTION_LENGTH = 110;

function TodoPage({ username }: TodoPageProps) {
  const [items, setItems] = useState<ToDoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  const loadItems = useCallback(async () => {
    if (!username) return;
    setLoading(true);
    try {
      const data = await fetchToDos(username);
      setItems(data || []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load items');
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    const description = newDescription.trim();
    if (!description) return;
    try {
      const created = await createToDo(username, description);
      if (created) setItems((prev) => [...prev, created]);
      setNewDescription('');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create item');
    }
  };

  const handleToggle = async (item: ToDoItem) => {
    const updated = { ...item, completed: !item.completed };
    try {
      await updateToDo(username, updated);
      setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update item');
    }
  };

  const startEditing = (item: ToDoItem) => {
    setEditingId(item.id);
    setEditingText(item.description);
  };

  const commitEdit = async () => {
    if (!editingId) return;
    const item = items.find((it) => it.id === editingId);
    if (!item) return;
    const updated = { ...item, description: editingText.trim() };
    try {
      await updateToDo(username, updated);
      setItems((prev) => prev.map((it) => (it.id === editingId ? updated : it)));
      setEditingId(null);
      setEditingText('');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update item');
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingText('');
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteToDo(username, id);
      setItems((prev) => prev.filter((it) => it.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete item');
    }
  };

  const trimmedNewLength = newDescription.trim().length;
  const canAdd = trimmedNewLength >= MIN_DESCRIPTION_LENGTH && trimmedNewLength <= MAX_DESCRIPTION_LENGTH;
  const trimmedEditLength = editingText.trim().length;
  const canSaveEdit = trimmedEditLength >= MIN_DESCRIPTION_LENGTH && trimmedEditLength <= MAX_DESCRIPTION_LENGTH;

  return (
    <Box sx={{ p: 3 }}>
      <Card className="todo-card" elevation={2}>
        <CardContent>
          <Typography variant="h5" component="h1">{username || 'Anonymous'}'s To-Do List</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Add tasks, mark them done, edit inline. {items.length} items
          </Typography>

          <Box component="form" sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }} onSubmit={handleAdd}>
            <Box sx={{ flex: 1 }}>
              <TextField
                fullWidth
                placeholder={`Description (${MIN_DESCRIPTION_LENGTH}-${MAX_DESCRIPTION_LENGTH} characters)`}
                value={newDescription}
                slotProps={{ htmlInput: { minLength: MIN_DESCRIPTION_LENGTH, maxLength: MAX_DESCRIPTION_LENGTH } }}
                onChange={(e) => setNewDescription(e.target.value)}
                required
                helperText={`${trimmedNewLength}/${MAX_DESCRIPTION_LENGTH} characters (minimum ${MIN_DESCRIPTION_LENGTH})`}
                size="small"
              />
            </Box>
            <Button type="submit" variant="contained" startIcon={<AddIcon />} disabled={!canAdd}>
              Add
            </Button>
          </Box>

          {error && <Alert severity="error" sx={{ mt: 3 }}>{error}</Alert>}
          {loading && (
            <Stack direction="row" spacing={1} sx={{ mt: 3, color: 'text.secondary', alignItems: 'center' }}>
              <CircularProgress size={18} />
              Loading...
            </Stack>
          )}

          {!loading && items.length > 0 && (
            <List disablePadding sx={{ mt: 3 }}>
              {items.map((item) => {
                const isEditing = editingId === item.id;
                return (
                  <ListItem key={item.id} className="todo-list-item" disableGutters sx={{ gap: 1.5 }}>
                    <Checkbox
                      checked={!!item.completed}
                      onChange={() => handleToggle(item)}
                      slotProps={{ input: { 'aria-label': `Mark ${item.description} complete` } }}
                    />

                    {!isEditing && (
                      <Typography
                        component="span"
                        sx={{
                          flexGrow: 1,
                          textDecoration: item.completed ? 'line-through' : 'none',
                          color: item.completed ? 'text.secondary' : 'text.primary'
                        }}
                        onDoubleClick={() => startEditing(item)}
                        role="textbox"
                      >
                        {item.description}
                      </Typography>
                    )}

                    {isEditing && (
                      <Box
                        component="form"
                        sx={{ display: 'flex', flexGrow: 1, gap: 1 }}
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitEdit();
                        }}
                      >
                        <TextField
                          fullWidth
                          size="small"
                          value={editingText}
                          slotProps={{ htmlInput: { minLength: MIN_DESCRIPTION_LENGTH, maxLength: MAX_DESCRIPTION_LENGTH } }}
                          autoFocus
                          onChange={(e) => setEditingText(e.target.value)}
                        />
                        <Button type="button" variant="outlined" color="inherit" onClick={cancelEdit}>
                          Cancel
                        </Button>
                        <Button type="submit" variant="contained" startIcon={<CheckIcon />} disabled={!canSaveEdit}>
                          Save
                        </Button>
                      </Box>
                    )}

                    {!isEditing && (
                      <Button color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete(item.id)}>
                        Remove
                      </Button>
                    )}
                  </ListItem>
                );
              })}
            </List>
          )}

          {!loading && !items.length && (
            <Typography color="text.secondary" sx={{ mt: 3 }}>No items yet. Add your first task above.</Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}

export default TodoPage;
